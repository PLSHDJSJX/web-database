# Multi-stage Dockerfile
# Stage 1: build client
FROM node:18-alpine AS builder

WORKDIR /app

# Copy client sources and install + build
COPY client/package.json client/package-lock.json* ./client/
WORKDIR /app/client
RUN npm ci --production=false || npm install
COPY client/ .
RUN npm run build

# Stage 2: server
FROM node:18-alpine

WORKDIR /app

# Install server dependencies
COPY server/package.json server/package-lock.json* ./server/
WORKDIR /app/server
RUN npm ci --only=production || npm install --only=production

# Copy server source
COPY server/ . 

# Copy built client into server static folder
COPY --from=builder /app/client/dist ../client/dist

# Ensure data directory exists and mount point
RUN mkdir -p /app/data
VOLUME ["/app/data"]

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["node", "server.js"]