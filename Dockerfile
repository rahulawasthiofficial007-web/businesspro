# BusinessHub Pro - Docker Configuration
# Production-ready containerization with multi-stage builds

# Base Node.js image
FROM node:18-alpine AS base

# Install dependencies
FROM base AS deps
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies for build)
RUN npm ci --include=dev

# Build stage
FROM base AS builder
WORKDIR /app

# Copy dependencies
COPY --from=deps /app/node_modules ./node_modules

# Copy source code
COPY . .

# Build the application (if needed)
# RUN npm run build

# Production stage
FROM base AS runner
WORKDIR /app

# Create non-root user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 businesshub

# Install production dependencies only
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Copy built application (if build step was used)
# COPY --from=builder --chown=businesshub:nodejs /app/dist ./dist

# Copy source files
COPY --chown=businesshub:nodejs . .

# Create necessary directories
RUN mkdir -p logs uploads temp && \
    chown -R businesshub:nodejs logs uploads temp

# Set permissions
RUN chmod +x scripts/*.sh 2>/dev/null || true

# Switch to non-root user
USER businesshub

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node scripts/health-check.js || exit 1

# Start the application
CMD ["npm", "start"]