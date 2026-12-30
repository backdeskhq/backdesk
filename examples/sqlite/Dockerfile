# The public demo (public.js): the Orvana demo, one private sandbox per visitor.
# Build context: this folder. The `backdesk` package comes from npm, as in any app.
#
#   docker build -t backdesk-demo examples/sqlite
#   docker run -p 3050:3050 -e BACKDESK_LICENSE=BD1.… backdesk-demo
FROM node:22-bookworm-slim

ENV NODE_ENV=production
WORKDIR /app

COPY package.json ./
# package.json asks for any version of `backdesk`, so it does not change when one is published, and Docker
# would reuse the cached `npm install` with the old version. This file changes with each release: the
# install below runs again.
ADD https://registry.npmjs.org/backdesk/latest /tmp/backdesk-latest.json
RUN npm install --omit=dev --no-audit --no-fund && npm cache clean --force

COPY models.js seed.js admin.js display.js public.js public-bar.js ./

# The sandboxes are written in the temporary directory and deleted with the container
ENV PORT=3050
USER node
EXPOSE 3050
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3050) + '/health').then(r => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

CMD ["node", "public.js"]
