# Production image: build once, run `next start`.
# The database, photos, receipts and backups live in /app/data — mount a
# persistent volume there (Railway: Volume with mount path /app/data).

FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
# better-sqlite3 ships ready-made binaries, so no compiler is needed
# (--ignore-scripts stops npm from trying to rebuild it with node-gyp).
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build && npm prune --omit=dev

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    DATABASE_PATH=/app/data/crm.db \
    UPLOADS_DIR=/app/data/uploads \
    BACKUP_DIR=/app/data/backups \
    APP_TIMEZONE=Asia/Tashkent \
    PORT=3000
COPY --from=build /app/package.json /app/next.config.mjs ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/db ./db
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/src ./src
RUN mkdir -p /app/data
EXPOSE 3000
# Migrations run automatically on start; PORT comes from the host (Railway sets it).
CMD ["npx", "next", "start"]
