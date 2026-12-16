FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json

RUN npm ci --workspace=backend --include-workspace-root --ignore-scripts

COPY backend ./backend

EXPOSE 3000
CMD ["npm", "run", "dev", "--workspace=backend"]
