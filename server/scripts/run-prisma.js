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

        // Load environment variables via ConfigReader (.env support) without constructing DB credentials
        ConfigReader.getInstance();

        const isGenerateOnly = prismaArgs[0] === 'generate';
        const DATABASE_URL = process.env.DATABASE_URL;
        if (!DATABASE_URL && !isGenerateOnly) {
            throw new Error('DATABASE_URL environment variable is required.');
        }

        if (DATABASE_URL) {
            try {
                const parsed = new URL(DATABASE_URL);
                console.log(`Using DATABASE_URL: ${parsed.protocol}//${parsed.username}:***@${parsed.host}${parsed.pathname}`);
            } catch {
                console.log('Using DATABASE_URL from environment');
            }
        }

        // Run Prisma command strictly with DATABASE_URL from environment
        const result = spawnSync('npx', ['prisma', ...prismaArgs], {
            stdio: 'inherit',
            shell: process.platform === 'win32',
            env: {
                ...process.env,
                ...(DATABASE_URL ? { DATABASE_URL } : {})
            }
        });

        if (result.error) {
            console.error('Failed to execute prisma:', result.error);
            process.exit(1);
        }

        process.exit(result.status ?? 1);
    } catch (error) {
        console.error('Failed to load configuration:', error.message);
        console.error('Error details:', error);
        process.exit(1);
    }
}

runPrismaCommand();
