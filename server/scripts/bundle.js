/* eslint-disable @typescript-eslint/no-var-requires */
const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');

const serverRoot = path.resolve(__dirname, '..');
const distDir = path.join(serverRoot, 'dist');
const entryFile = path.join(distDir, 'main.js');

if (!fs.existsSync(entryFile)) {
    console.error(`Missing compiled entry file: ${entryFile}`);
    process.exit(1);
}

buildSync({
    entryPoints: [entryFile],
    outfile: entryFile,
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node20',
    allowOverwrite: true,
    keepNames: true,
    sourcemap: false,
    external: [
        '@prisma/client',
        '.prisma/client',
        'bcrypt',
        '@nestjs/platform-express',
        '@nestjs/websockets',
        '@nestjs/websockets/socket-module',
        'class-validator',
        'class-transformer',
        'class-transformer/storage',
        'cache-manager',
        '@fastify/middie',
        'pug',
        'ejs',
        'eta',
        '@grpc/grpc-js',
        '@grpc/proto-loader',
        'kafkajs',
        'mqtt',
        'nats',
        'ioredis'
    ]
});

// Copy environment config and static assets beside dist/main.js for serverless runtimes
for (const folder of ['envs', 'public']) {
    const src = path.join(serverRoot, folder);
    const dest = path.join(distDir, folder);
    if (fs.existsSync(src)) {
        fs.cpSync(src, dest, { recursive: true });
    }
}

// Mirror external native/engine packages into dist/node_modules for runtimes that omit server/node_modules
const externalPkgs = ['.prisma', '@prisma/client', 'bcrypt', 'node-addon-api', 'node-gyp-build'];
for (const pkg of externalPkgs) {
    const src = path.join(serverRoot, 'node_modules', pkg);
    const dest = path.join(distDir, 'node_modules', pkg);
    if (fs.existsSync(src)) {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.cpSync(src, dest, { recursive: true });
    }
}

console.log('Successfully bundled server/dist/main.js with esbuild.');
