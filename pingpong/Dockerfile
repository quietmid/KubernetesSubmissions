FROM alpine:latest

RUN apk add --no-cache util-linux bash nodejs

WORKDIR /app

COPY server.js .

CMD ["node", "server.js"]