import { existsSync } from 'node:fs';
import { join } from 'node:path';
import compression from '@fastify/compress';
import fastifyCookies from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import fastifyCsrf from '@fastify/csrf-protection';
import fastifyHelmet from '@fastify/helmet';
import fastifyMultipart from '@fastify/multipart';
import fastifyRateLimit from '@fastify/rate-limit';
import { fastifyStatic } from '@fastify/static';
import fastifyView from '@fastify/view';
import { Logger, VersioningType } from '@nestjs/common';
import { NestFactory, Reflector } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import * as chalk from 'chalk';
import * as handlebars from 'handlebars';
import { Chalk, HttpExceptionFilter, PayloadGuard, RequestX, ResponseTransformInterceptor, fileCleaner } from '~/common';
import { AppModule } from './app.module';
import { appConfig } from './configs';

class App {
    private app: NestFastifyApplication;
    private reflector: Reflector;

    async createApp() {
        const chalkLogger = new Chalk();

        const fastifyAdapter = new FastifyAdapter({
            logger: appConfig.fastify.adapter.logger,
            trustProxy: appConfig.fastify.adapter.trustProxy, // Enable if behind reverse proxy (load balancer, nginx)
            ignoreTrailingSlash: appConfig.fastify.adapter.ignoreTrailingSlash, // Treat /api/users and /api/users/ as same route
            ignoreDuplicateSlashes: appConfig.fastify.adapter.ignoreDuplicateSlashes, // Treat /api//users as /api/users
            caseSensitive: appConfig.fastify.adapter.caseSensitive, // Make routes case insensitive
            maxParamLength: appConfig.fastify.adapter.maxParamLength // Maximum length for URL parameters
        });

        // Override registerJsonContentParser to handle empty bodies gracefully
        (fastifyAdapter as any).registerJsonContentParser = function (this: any, rawBody: boolean) {
            const contentType = 'application/json';
            const withRawBody = !!rawBody;
            const { bodyLimit } = this.getInstance().initialConfig;
            this.useBodyParser(contentType, withRawBody, { bodyLimit }, (req: any, body: any, done: any) => {
                if (
                    !body ||
                    (Buffer.isBuffer(body) && body.length === 0) ||
                    (typeof body === 'string' && body.trim() === '')
                ) {
                    return done(null, {});
                }
                const { onProtoPoisoning, onConstructorPoisoning } = this.instance.initialConfig;
                const defaultJsonParser = this.instance.getDefaultJsonParser(
                    onProtoPoisoning || 'error',
                    onConstructorPoisoning || 'error'
                );
                defaultJsonParser(req, body, done);
            });
        };

        this.app = await NestFactory.create<NestFastifyApplication>(AppModule, fastifyAdapter, {
            logger: chalkLogger,
            bufferLogs: appConfig.server.bufferLogs, // Buffer logs during startup for better performance
            abortOnError: appConfig.server.abortOnError // Continue startup even if some modules fail
        });

        // Cache reflector instance for reuse across guards and interceptors
        this.reflector = this.app.get(Reflector);
    }

    // Set up Fastify hooks
    setupHooks() {
        const appInstance = this.app.getHttpAdapter().getInstance();

        // Add performance monitoring hook
        if (appConfig.fastify.hooks.enableRequestTiming) {
            appInstance.addHook('onRequest', async (request: RequestX) => {
                request.startTime = Date.now(); // Track request start time for performance monitoring
            });
        }

        // File cleanup hook
        appInstance.addHook('onResponse', async (request: RequestX) => {
            // Log response time in development if performance logging is enabled
            if (
                appConfig.fastify.hooks.performanceLogging &&
                appConfig.server.mode === 'development' &&
                request.startTime
            ) {
                const duration = Date.now() - request.startTime;
                if (duration > appConfig.fastify.hooks.slowRequestThreshold) {
                    console.log(`Slow request: ${request.method} ${request.url} - ${duration}ms`);
                }
            }

            // Always cleanup files asynchronously without blocking the response
            setImmediate(() => fileCleaner(request));
        });
    }

    // Register Fastify plugins based on configuration with proper ordering and settings
    async setupPlugins() {
        // Security plugins first (critical for security)
        if (appConfig.plugins.helmet.enabled) {
            await this.app.register(fastifyHelmet, {
                contentSecurityPolicy: false,
                crossOriginResourcePolicy: { policy: 'cross-origin' },
                crossOriginEmbedderPolicy: false,
                crossOriginOpenerPolicy: false,
                referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
            });
        }

        // Register core plugins in parallel where dependencies allow
        const corePlugins = [];

        if (appConfig.plugins.cors.enabled) {
            corePlugins.push(
                this.app.register(fastifyCors, {
                    origin: (origin: string, cb: (err: Error | null, allow?: boolean) => void) => {
                        // Allow requests with no origin (mobile apps, Postman, curl)
                        if (!origin) {
                            return cb(null, true);
                        }
                        // Allow configured origins
                        const allowedOrigins = Array.isArray(appConfig.plugins.cors.origin)
                            ? appConfig.plugins.cors.origin
                            : [appConfig.plugins.cors.origin];
                        if (allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
                            return cb(null, true);
                        }
                        // Allow localhost and local LAN IPs (192.168.x.x, 10.x.x.x, 172.16-31.x.x) on any port
                        if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin)) {
                            return cb(null, true);
                        }
                        // Allow railway / vercel / render domains
                        if (/\.railway\.app$|\.vercel\.app$|\.onrender\.com$/.test(origin)) {
                            return cb(null, true);
                        }
                        // In development mode, allow any origin
                        if (appConfig.server.mode === 'development') {
                            return cb(null, true);
                        }
                        return cb(null, false);
                    },
                    credentials: appConfig.plugins.cors.credentials,
                    methods: appConfig.plugins.cors.methods
                })
            );
        }

        if (appConfig.plugins.cookies.enabled) {
            corePlugins.push(this.app.register(fastifyCookies)); // Enable cookie parsing and signing
        }

        await Promise.all(corePlugins);

        // Register multipart plugin with performance optimizations
        if (appConfig.plugins.multipart.enabled) {
            await this.app.register(fastifyMultipart, {
                limits: appConfig.plugins.multipart.limits, // File size and field limits
                attachFieldsToBody: appConfig.plugins.multipart.attachFieldsToBody, // Prevent automatic parsing to body for better performance
                sharedSchemaId: appConfig.plugins.multipart.sharedSchemaId // Enable schema sharing for validation
            });
        }

        // Register CSRF protection
        if (appConfig.plugins.csrf.enabled) {
            await this.app.register(fastifyCsrf); // CSRF protection for state-changing operations
        }

        // Register static file serving with optimization settings
        if (appConfig.plugins.static.enabled) {
            const staticRoot = [
                join(process.cwd(), 'public'),
                join(__dirname, 'public'),
                join(__dirname, '..', appConfig.plugins.static.root)
            ].find(candidate => existsSync(candidate));

            if (staticRoot) {
                await this.app.register(fastifyStatic, {
                    root: staticRoot, // Root directory for static files
                    prefix: appConfig.plugins.static.prefix, // URL prefix for static files
                    cacheControl: appConfig.plugins.static.cacheControl, // Enable Cache-Control headers
                    maxAge: appConfig.plugins.static.maxAge, // Cache duration for static files
                    etag: appConfig.plugins.static.etag, // Enable ETags for better caching
                    lastModified: appConfig.plugins.static.lastModified, // Enable Last-Modified headers
                    immutable: appConfig.plugins.static.immutable // Mark static assets as immutable for better caching
                });
            }
        }

        // Configure rate limiting with settings from config if enabled
        if (appConfig.plugins.rateLimit.enabled) {
            const rateLimitConfig: {
                max: number;
                timeWindow: string;
                allowList: string[];
                skipOnError: boolean;
                ban?: number;
                addHeadersOnExceeding?: {
                    'x-ratelimit-limit': boolean;
                    'x-ratelimit-remaining': boolean;
                    'x-ratelimit-reset': boolean;
                };
            } = {
                max: appConfig.plugins.rateLimit.max, // Maximum requests per time window
                timeWindow: appConfig.plugins.rateLimit.timeWindow, // Time window for rate limiting
                allowList: appConfig.plugins.rateLimit.allowList, // IPs exempt from rate limiting
                skipOnError: appConfig.plugins.rateLimit.skipOnError // Don't block requests if rate limiter fails
            };

            // Add ban configuration if specified
            if (appConfig.plugins.rateLimit.ban) {
                rateLimitConfig.ban = appConfig.plugins.rateLimit.ban;
            }

            // Add rate limit headers if enabled
            if (appConfig.plugins.rateLimit.addHeaders) {
                rateLimitConfig.addHeadersOnExceeding = {
                    'x-ratelimit-limit': true,
                    'x-ratelimit-remaining': true,
                    'x-ratelimit-reset': true
                };
            }

            await this.app.register(fastifyRateLimit, rateLimitConfig);
        }

        // Compression settings
        if (appConfig.plugins.compression.enabled) {
            await this.app.register(compression, {
                encodings: appConfig.plugins.compression.encodings, // Supported compression encodings
                threshold: appConfig.plugins.compression.threshold, // Minimum response size to compress
                brotliOptions: appConfig.plugins.compression.brotliOptions, // Brotli compression options
                zlibOptions: {
                    level: appConfig.plugins.compression.zlibLevel, // Balance between compression ratio and speed
                    chunkSize: appConfig.plugins.compression.chunkSize // Chunk size for streaming compression
                },
                // Only compress specific content types for better performance
                customTypes: new RegExp(appConfig.plugins.compression.contentTypeFilter)
            });
        }
    }

    // Enable URI-based versioning using configuration
    setupVersioning() {
        this.app.setGlobalPrefix(appConfig.server.routePrefix, {
            exclude: ['hc']
        }); // API route prefix
        this.app.enableVersioning({
            type: VersioningType.URI, // Use URI-based versioning
            defaultVersion: appConfig.server.version // Default API version
        });
    }

    // Set up global guards
    setupGuards() {
        this.app.useGlobalGuards(new PayloadGuard(this.reflector)); // Global payload validation and sanitization
    }

    // Set up global error filters
    setUpFilters() {
        this.app.useGlobalFilters(new HttpExceptionFilter()); // Global exception handling
    }

    // Set up global interceptors
    setUpInterceptors() {
        this.app.useGlobalInterceptors(new ResponseTransformInterceptor(this.reflector)); // Global response formatting
    }

    // Start listening on the configured port with host binding
    async startServer() {
        const port = appConfig.server.port; // Server port from configuration
        const host = appConfig.server.host; // Server host binding from configuration

        await this.app.listen(port, host);
        const url = await this.app.getUrl();
        Logger.log(chalk.cyan(`Application is running on: ${url}`));

        // Log additional startup information
        if (appConfig.monitoring.startup.logProcessInfo) {
            Logger.log(chalk.green(`Process ID: ${process.pid}`));
            Logger.log(chalk.green(`Environment: ${appConfig.server.mode}`));
            Logger.log(chalk.green(`Node version: ${process.version}`));
        }
    }

    // Enable shutdown hooks for graceful cleanup
    async enableShutdownHooks() {
        this.app.enableShutdownHooks();

        // Add graceful shutdown handlers
        if (appConfig.gracefulShutdown.enabled) {
            appConfig.gracefulShutdown.signals.forEach(signal => {
                process.on(signal as NodeJS.Signals, async () => {
                    if (appConfig.gracefulShutdown.logShutdown) {
                        Logger.log(`${signal} received, shutting down gracefully`);
                    }
                    try {
                        await this.app.close();
                        Logger.log('Application closed gracefully');
                        process.exit(0);
                    } catch (error) {
                        Logger.error('Error during graceful shutdown:', error);
                        process.exit(1);
                    }
                });
            });
        }
    }

    // Set up the view engine using static imports so esbuild bundles without dynamic require()
    async setupViewEngine() {
        const templatesDir = [
            join(process.cwd(), appConfig.views.templatesDir),
            join(__dirname, 'views'),
            join(__dirname, '../..', appConfig.views.templatesDir)
        ].find(candidate => existsSync(candidate));

        if (!templatesDir) {
            return;
        }

        const appInstance = this.app.getHttpAdapter().getInstance();
        await appInstance.register(fastifyView as any, {
            engine: {
                handlebars
            },
            root: templatesDir
        });
    }

    async bootstrap() {
        try {
            // Core app creation
            await this.createApp();

            // Setup hooks
            this.setupHooks();

            // Plugin setup (sequential due to dependencies)
            await this.setupPlugins();

            // Application configuration
            await Promise.all([
                Promise.resolve(this.setupVersioning()),
                Promise.resolve(this.setupGuards()),
                Promise.resolve(this.setUpFilters()),
                Promise.resolve(this.setUpInterceptors()),
                this.setupViewEngine(),
                this.enableShutdownHooks()
            ]);

            // Start services
            await this.startServer();
        } catch (error) {
            Logger.error('Failed to bootstrap application:', error);
            process.exit(1);
        }
    }
}

(async () => {
    const app = new App();
    await app.bootstrap();
})();
