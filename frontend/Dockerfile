FROM node:20-alpine AS build

WORKDIR /app

ARG VITE_API_BASE_URL=http://localhost/api/v1
ARG VITE_WS_BASE_URL=ws://localhost/ws/reports/live
ARG VITE_MAPBOX_TOKEN=

ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
ENV VITE_WS_BASE_URL=$VITE_WS_BASE_URL
ENV VITE_MAPBOX_TOKEN=$VITE_MAPBOX_TOKEN

COPY frontend/package.json /app/package.json
COPY frontend/package-lock.json /app/package-lock.json
RUN if [ -f package-lock.json ]; then npm ci; else npm install; fi

COPY frontend /app
RUN npm run build

FROM nginx:1.27-alpine

COPY --from=build /app/dist /usr/share/nginx/html
COPY frontend/nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --retries=5 CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1
