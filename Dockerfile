# AshaVaani: build the static PWA, then serve it with nginx.
# docker compose up --build   ->  http://localhost:3000
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/out /usr/share/nginx/html
RUN printf 'server {\n  listen 80;\n  root /usr/share/nginx/html;\n  location / { try_files $uri $uri/ $uri/index.html /index.html; }\n  location = /sw.js { add_header Cache-Control "no-cache"; }\n  location = /manifest.webmanifest { default_type application/manifest+json; }\n}\n' > /etc/nginx/conf.d/default.conf
EXPOSE 80
