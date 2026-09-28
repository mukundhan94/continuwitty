FROM node:22-alpine AS web
WORKDIR /src/web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

FROM golang:1.25-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY cmd ./cmd
COPY internal ./internal
COPY db ./db
COPY web/*.go ./web/
COPY --from=web /src/web/dist ./web/dist
RUN CGO_ENABLED=0 go build -tags embedweb -trimpath -o /out/continuwitty ./cmd/continuwitty

FROM alpine:3.21
RUN apk add --no-cache ca-certificates tzdata wget \
    && addgroup -g 10001 app && adduser -D -u 10001 -G app app \
    && mkdir -p /srv/data && chown app:app /srv/data
COPY --from=build /out/continuwitty /usr/local/bin/continuwitty
USER app
WORKDIR /srv
EXPOSE 8000
ENTRYPOINT ["continuwitty"]
CMD ["serve", "--host", "0.0.0.0", "--data-dir", "/srv/data"]
