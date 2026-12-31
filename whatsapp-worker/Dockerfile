FROM node:22-alpine
WORKDIR /app
COPY scheduler.mjs scheduler.test.mjs ./
RUN node --test scheduler.test.mjs
USER node
ENV PORT=8080 DELIVERY_MODE=dry-run
EXPOSE 8080
CMD ["node", "scheduler.mjs"]
