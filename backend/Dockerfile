FROM node:22-alpine AS base
WORKDIR /app

COPY package.json package-lock.json ./
COPY backend/package.json ./backend/package.json

RUN apk add --no-cache python3 make g++ \
  && npm ci --workspace=backend --include-workspace-root

COPY backend ./backend

EXPOSE 3000
CMD ["npm", "run", "dev", "--workspace=backend"]
