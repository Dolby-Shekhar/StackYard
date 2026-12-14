# --- Stage 1: build frontend ---
FROM node:22-alpine AS frontend
WORKDIR /app
COPY frontend/package*.json ./
RUN npm install
COPY frontend/ .
RUN npm run build

# --- Stage 2: build backend ---
FROM node:22-alpine AS backend
WORKDIR /app
COPY backend/package*.json ./
RUN npm install --include=dev
COPY backend/ .
RUN npm run build

# --- Stage 3: runtime (nginx + node backend in one container) ---
FROM node:22-alpine
RUN apk add --no-cache nginx
WORKDIR /server
COPY --from=backend /app/node_modules ./node_modules
COPY --from=backend /app/dist ./dist
COPY --from=frontend /app/dist /usr/share/nginx/html
COPY --from=frontend /app/dist ./public
COPY frontend/nginx.conf /etc/nginx/templates/default.conf.template
COPY start.sh /start.sh
RUN chmod +x /start.sh
EXPOSE 80
CMD ["/start.sh"]
