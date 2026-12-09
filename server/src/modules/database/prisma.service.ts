import { Injectable, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { Chalk } from '~/common';
import { appConfig } from '~/configs';
import { seedDatabase } from './seed';

const { sql } = appConfig.database;

if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is required.');
}

@Injectable()
export class PrismaService extends PrismaClient implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly chalk = new Chalk('PrismaService');
    private static isSeeded = false;
    private static isConnected = false;

    constructor() {
        super({
            datasources: {
                db: {
                    url: process.env.DATABASE_URL // Use optimized connection string with performance parameters
                }
            },
            log: [
                // Environment-aware logging configuration (verbose query logging disabled for clean logs)
                ...(appConfig.server.mode === 'development'
                    ? [
                        { emit: 'event', level: 'info' }, // Log info messages in development
                        { emit: 'event', level: 'warn' } // Log warnings in development
                    ]
                    : []),
                { emit: 'event', level: 'error' } // Always log errors regardless of environment
            ] as Prisma.LogDefinition[],
            errorFormat: appConfig.server.mode === 'development' ? 'pretty' : 'minimal' // Pretty errors in dev, minimal in prod
        });

        this.setupEventHandlers();
    }

    private setupEventHandlers() {
        if (appConfig.server.mode === 'development') {
            this.$on('info' as never, (e: Prisma.LogEvent) => {
                this.chalk.info(e.message);
            });
        }

        // Always log errors and warnings
        this.$on('error' as never, (e: Prisma.LogEvent) => {
            this.chalk.error(`Database error: ${e.message}`);
        });

        this.$on('warn' as never, (e: Prisma.LogEvent) => {
            this.chalk.warn(`Database warning: ${e.message}`);
        });
    }

    async onApplicationBootstrap() {
        try {
            if (!PrismaService.isConnected) {
                let retries = 5;
                const delay = 3000; // 3 seconds
                while (retries > 0) {
                    try {
                        await this.$connect(); // Connect to database using optimized connection parameters
                        PrismaService.isConnected = true;
                        this.chalk.success('Database connection established');
                        break;
                    } catch (error) {
                        retries--;
                        this.chalk.warn(`Database connection failed. Retries remaining: ${retries}. Error: ${error.message}`);
                        if (retries === 0) {
                            throw error;
                        }
                        await new Promise(resolve => setTimeout(resolve, delay));
                    }
                }
            }

            // Run seeding asynchronously to not block startup if database seeding is enabled
            if (!PrismaService.isSeeded && sql.allowSeed) {
                setImmediate(async () => {
                    try {
                        await seedDatabase();
                        PrismaService.isSeeded = true;
                        this.chalk.success('Database seeding completed');
                    } catch (error) {
                        this.chalk.error('Database seeding failed:', error);
                    }
                });
            }
        } catch (error) {
            this.chalk.error('Failed to connect to database:', error);
            throw error;
        }
    }

    async onModuleDestroy() {
        if (PrismaService.isConnected) {
            await this.$disconnect(); // Gracefully disconnect from database
            PrismaService.isConnected = false;
            this.chalk.info('Database connection closed');
        }
    }

    // Add health check method for monitoring
    async healthCheck(): Promise<boolean> {
        try {
            await this.$queryRaw`SELECT 1`; // Simple query to check database connectivity
            return true;
        } catch {
            return false;
        }
    }

    async executeTransaction<T>(
        fn: (tx: Prisma.TransactionClient) => Promise<T>,
        options?: {
            maxWait?: number;
            timeout?: number;
            isolationLevel?: Prisma.TransactionIsolationLevel;
        }
    ): Promise<T> {
        return this.$transaction(fn, {
            maxWait: options?.maxWait || 5000, // 5 seconds default wait time
            timeout: options?.timeout || sql.performance.queryTimeout, // Use configured query timeout
            isolationLevel: options?.isolationLevel
        });
    }

    // Add connection pool status for monitoring
    getConnectionInfo() {
        let maskedConnectionString = 'not-configured';
        if (process.env.DATABASE_URL) {
            try {
                const parsed = new URL(process.env.DATABASE_URL);
                maskedConnectionString = `${parsed.protocol}//${parsed.username}:***@${parsed.host}${parsed.pathname}`;
            } catch {
                maskedConnectionString = 'configured';
            }
        }
        return {
            isConnected: PrismaService.isConnected,
            isSeeded: PrismaService.isSeeded,
            connectionString: maskedConnectionString,
            performanceConfig: {
                poolTimeout: sql.performance.poolTimeout,
                socketTimeout: sql.performance.socketTimeout,
                connectTimeout: sql.performance.connectTimeout,
                queryTimeout: sql.performance.queryTimeout
            }
        };
    }
}
