FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci --workspace backend --omit=dev
COPY backend/src backend/src
USER node
EXPOSE 5000
CMD ["node","backend/src/server.js"]
