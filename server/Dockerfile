# Stage 1: Build stage
FROM node:22-alpine AS builder

WORKDIR /app

# Install dependencies needed for compiling prisma and native libraries
RUN apk add --no-cache openssl

COPY package*.json ./
COPY prisma ./prisma/

# Install all dependencies (including devDependencies for Nest CLI build)
RUN npm ci

# Copy the rest of the application files
COPY . .

# Generate Prisma Client and build the application
RUN npx prisma generate
RUN npm run build

# Stage 2: Runner stage
FROM node:22-alpine AS runner

WORKDIR /app

# Install runtime dependencies (Prisma client requires openssl)
RUN apk add --no-cache openssl

# Copy package descriptors and node_modules
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules

# Copy build artifacts and configuration files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/envs ./envs
COPY --from=builder /app/public ./public
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/tsconfig*.json ./

# Set environment
ENV NODE_ENV=production
ENV PORT=5050

# Expose port
EXPOSE 5050

# Run migrations and start server
CMD ["npm", "run", "start"]
