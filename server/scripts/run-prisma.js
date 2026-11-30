/* eslint-disable @typescript-eslint/no-var-requires */
// First set environment variable before any imports
const env = process.env.NODE_ENV;

if (!env) {
    console.error('NODE_ENV is not set. Please set it to "development", "production" or "test".');
    process.exit(1);
}

// Register tsconfig-paths with the migrations config
require('ts-node').register({
    project: 'tsconfig.migrations.json',
    transpileOnly: true,
    compilerOptions: {
        module: 'commonjs'
    }
});

// Also register tsconfig-paths for module resolution
require('tsconfig-paths/register');

const { spawnSync } = require('node:child_process');

const [, , ...prismaArgs] = process.argv;

if (!prismaArgs.length) {
    console.error('No Prisma command provided');
    process.exit(1);
}

async function runPrismaCommand() {
    try {
        // In production, the src directory is not copied to the runner stage, only dist.
        // Try loading from dist first (compiled code), and fall back to src (development).
        let ConfigReader;
        try {
            const module = require('../dist/configs/environments/environment.reader');
            ConfigReader = module.ConfigReader;
        } catch (distError) {
            try {
                const module = require('src/configs/environments/environment.reader');
                ConfigReader = module.ConfigReader;
            } catch (srcError) {
                console.error('Failed to load environment reader from dist or src:');
                console.error('Dist error:', distError.message);
                console.error('Src error:', srcError.message);
                throw srcError;
            }
        }

        // Get the config instance
        const appConfig = ConfigReader.getInstance().config;

        // Extract database configuration
        const dbConfig = appConfig.database?.sql || {};
        const { username, password, host, port, database } = dbConfig;

        const encodedPassword = encodeURIComponent(password);
        const DATABASE_URL = `mysql://${username}:${encodedPassword}@${host}:${port}/${database}?connection_limit=${1}`;
        console.log(`Using DATABASE_URL: mysql://${username}:***@${host}:${port}/${database}`);

        // Run Prisma command with the constructed DATABASE_URL
        const result = spawnSync('npx', ['prisma', ...prismaArgs], {
            stdio: 'inherit',
            env: {
                ...process.env,
                DATABASE_URL
            }
        });

        process.exit(result.status ?? 0);
    } catch (error) {
        console.error('Failed to load configuration:', error.message);
        console.error('Error details:', error);
        process.exit(1);
    }
}

runPrismaCommand();
