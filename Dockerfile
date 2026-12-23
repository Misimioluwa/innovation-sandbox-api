# Stage 1: Install dependencies, compile TypeScript, and prune devDependencies
FROM node:22-slim AS builder

WORKDIR /app

# Copy manifests first so Docker caches `npm ci` when source code changes
COPY package.json package-lock.json ./
RUN npm ci

COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
RUN npm run build && npm prune --omit=dev

# Stage 2: Minimal production runtime image (no devDependencies or TS source)
FROM node:22-slim AS runtime

WORKDIR /app
ENV NODE_ENV=production

COPY package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist

# Run as the built-in non-root `node` user for defense in depth
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "dist/server.js"]
