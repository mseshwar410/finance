# Stage 1: Build stage
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Support build arguments for runtime-injected env parameters during build phase
ARG VITE_API_BASE_URL
ARG VITE_API_VERSION=v1
ARG VITE_APP_TITLE=fin-Ser-live

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_API_VERSION=$VITE_API_VERSION
ENV VITE_APP_TITLE=$VITE_APP_TITLE

# Build application with production configs
RUN npm run build

# Stage 2: Serve stage
FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
