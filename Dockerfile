FROM node:24-bookworm-slim AS web
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run web

FROM python:3.14-slim AS assets
WORKDIR /src
COPY --from=web /src/ ./
RUN python server/build.py
FROM python:3.14-slim
WORKDIR /app
COPY server/requirements-v300.txt .
RUN pip install --no-cache-dir -r requirements-v300.txt && useradd -u 10001 -m campus && mkdir /var/lib/qingli && chown campus /var/lib/qingli
COPY server/*.py ./
COPY server/site/roads.json site/
COPY server/tools/geo75.py tools/
COPY --from=assets /src/server/tools/v300.* tools/
ENV CAMPUS_CONTAINER=1 CAMPUS_DATA=/var/lib/qingli PYTHONDONTWRITEBYTECODE=1
USER campus
EXPOSE 8818
CMD ["python", "live300.py", "--quiet"]
