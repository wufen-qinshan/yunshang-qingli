FROM node:24-bookworm-slim AS graph
WORKDIR /src
COPY walk.js places.json ./
COPY fullstack/graph.mjs fullstack/
RUN node fullstack/graph.mjs > /graph.json

FROM python:3.14-slim AS routing
WORKDIR /app
RUN pip install --no-cache-dir aiohttp==3.14.5
COPY fullstack/routing/service.py .
COPY --from=graph /graph.json .
USER 10001
CMD ["python", "-B", "service.py"]

FROM node:24-bookworm-slim AS build
WORKDIR /src/fullstack
COPY fullstack/package*.json ./
RUN npm ci --no-fund --no-audit
COPY . /src/
RUN npm run build && npm test && npm prune --omit=dev --no-fund --no-audit

FROM node:24-bookworm-slim AS campus
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /src/fullstack/node_modules ./node_modules
COPY --from=build /src/fullstack/dist ./dist
USER node
EXPOSE 8820
CMD ["node", "dist/api/main.js"]
