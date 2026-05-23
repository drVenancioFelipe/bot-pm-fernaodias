FROM node:20-alpine

LABEL maintainer="Base Comunitária Fernão Dias"
LABEL description="Bot PM — Registro automatizado de ocorrências"

WORKDIR /app

# Instalar dependências de sistema (para canvas/sharp se necessário)
RUN apk add --no-cache python3 make g++

# Copiar manifesto e instalar dependências
COPY package*.json ./
RUN npm ci --omit=dev

# Copiar código-fonte
COPY . .

# Criar diretórios persistentes
RUN mkdir -p session logs

# Expor pasta de sessão e logs como volumes
VOLUME ["/app/session", "/app/logs"]

# Usuário não-root para segurança
RUN addgroup -S botpm && adduser -S botpm -G botpm
RUN chown -R botpm:botpm /app
USER botpm

CMD ["node", "src/index.js"]
