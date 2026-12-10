# Сервер раздаёт те же файлы и хранит списки в PostgreSQL.
# Порт берётся из $PORT (по умолчанию 8080), база — из $DATABASE_URL.
FROM node:22-slim

ENV NODE_ENV=production \
    PORT=8080

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY index.html styles.css data.js ui.js app.js sync.js server.js ./
COPY favicon.png apple-touch-icon.png ./

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 8080) + '/api/health').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"

CMD ["node", "server.js"]
