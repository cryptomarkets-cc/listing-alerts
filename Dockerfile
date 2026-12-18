# syntax=docker/dockerfile:1
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json tsconfig.json ./
RUN npm ci --ignore-scripts
COPY src ./src
RUN npx tsc -p tsconfig.json

FROM node:20-alpine
ENV NODE_ENV=production \
    STATE_FILE=/data/listing-alerts-state.json
WORKDIR /app
COPY --from=build /app/package.json ./
COPY --from=build /app/build/src ./build/src
RUN mkdir /data && chown node:node /data
# The image's built-in unprivileged user (uid 1000).
USER node
VOLUME /data
ENTRYPOINT ["node", "/app/build/src/cli.js"]
