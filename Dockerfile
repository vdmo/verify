FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8782

COPY package.json server.mjs index.html docs.html dashboard.html insights.html audit.html partners.html styles.css app.js flow-canvas.js refund-sim.js pdf-gate.js site-nav.js ./
COPY assets ./assets
COPY docs ./docs
COPY embed ./embed
COPY products ./products

RUN chown -R node:node /app
USER node

EXPOSE 8782

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8782/healthz || exit 1

CMD ["node", "server.mjs"]
