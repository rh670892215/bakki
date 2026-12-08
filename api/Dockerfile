# syntax=docker/dockerfile:1
FROM golang:1.27-alpine AS build
# 国内构建可传 --build-arg GOPROXY=https://goproxy.cn,direct
ARG GOPROXY=https://proxy.golang.org,direct
ARG VERSION=dev
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
# timetzdata：把时区数据编进二进制，scratch 镜像里也能正确处理时区
RUN CGO_ENABLED=0 go build -trimpath -tags timetzdata \
      -ldflags="-s -w -X main.version=${VERSION}" -o /out/server ./cmd/server

# 运行镜像只包含二进制与 CA 证书；不依赖 gcr.io 等境外源，国内服务器也能构建。
FROM scratch
COPY --from=build /etc/ssl/certs/ca-certificates.crt /etc/ssl/certs/
COPY --from=build /out/server /server
USER 65532:65532
EXPOSE 8080
ENTRYPOINT ["/server"]
