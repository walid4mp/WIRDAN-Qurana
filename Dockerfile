# API + admin panel in one image. Build from the repository root.
FROM node:22-slim AS admin
WORKDIR /w
COPY apps/admin/package*.json apps/admin/
RUN cd apps/admin && npm ci
COPY apps/admin apps/admin
# The panel reuses the app's texts and types.
COPY apps/mobile/src apps/mobile/src
RUN cd apps/admin && npm run build

FROM node:22-slim
ENV NODE_ENV=production ADMIN_DIR=/app/apps/admin/dist
WORKDIR /app/apps/api
COPY apps/api/package*.json ./
RUN npm ci --omit=dev
COPY apps/api/src src
COPY apps/api/migrations migrations
COPY apps/mobile/src/data/quiz.json apps/mobile/src/data/legal.json apps/mobile/src/data/checksums.json apps/mobile/src/data/riwayat.json /app/apps/mobile/src/data/
COPY --from=admin /w/apps/admin/dist /app/apps/admin/dist
USER node
EXPOSE 8080
CMD ["node", "src/server.ts"]
