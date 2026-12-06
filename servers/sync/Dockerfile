# The sync server of the Spline multiplayer demo. Fly.io builds this image (fly.toml).
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package.json ./
RUN npm install --omit=dev --no-package-lock --ignore-scripts && npm cache clean --force
COPY src ./src
USER node
EXPOSE 8080
CMD ["node", "src/main.js"]
