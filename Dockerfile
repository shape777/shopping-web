# Веб-версия Shopping — обычные файлы, которые раздаёт nginx.
# Порт берётся из $PORT (по умолчанию 8080), чтобы образ работал и на Cloud Run.
FROM nginx:1.27-alpine

ENV PORT=8080 \
    NGINX_ENVSUBST_FILTER=PORT

COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY index.html styles.css data.js ui.js app.js favicon.png apple-touch-icon.png /usr/share/nginx/html/

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s \
  CMD wget -qO- "http://127.0.0.1:${PORT}/" > /dev/null || exit 1
