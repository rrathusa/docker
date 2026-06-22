FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install --omit=dev \
    && npm cache clean --force

COPY --chown=node:node server.js ./server.js

ENV NODE_ENV=production
ENV BACKEND_PORT=3001

USER node

EXPOSE 3001

CMD ["npm", "start"]
