# 🚔 Bot PM — Base Comunitária Fernão Dias

Bot automatizado para registro de ocorrências de segurança pública enviadas em grupo de WhatsApp, com validação via IA (Claude Haiku) e integração com Trello.

---

## Fluxo de funcionamento

```
Morador envia mensagem com #basecomunitariafernaodias
        ↓
Bot detecta a tag no grupo
        ↓
Claude Haiku valida os campos e extrai dados estruturados
        ↓
  ┌─────────────────────────────────────────┐
  │ Válido?                                 │
  │  ✅ Sim → Card criado no Trello (To Do) │
  │  ❌ Não → Resposta com erros + modelo   │
  └─────────────────────────────────────────┘
        ↓
Bot responde no grupo com confirmação ou orientação
```

## Formato obrigatório da mensagem

```
#basecomunitariafernaodias
Data/Hora: DD/MM/AAAA HH:MM
Local: endereço completo ou ponto de referência
Modalidade: roubo | furto | estelionato | vandalismo | ...
Número do Boletim de Ocorrência: XXXX-XXXXXX ou "não registrado"
(+ imagem anexada obrigatoriamente)
```

---

## Pré-requisitos

| Ferramenta | Versão mínima |
|------------|---------------|
| Node.js    | 20.x          |
| npm        | 10.x          |
| Docker     | 24.x (opcional, recomendado para produção) |

---

## Instalação rápida (desenvolvimento)

```bash
# 1. Clonar o repositório
git clone https://github.com/SEU_USUARIO/bot-pm-fernaodias.git
cd bot-pm-fernaodias

# 2. Instalar dependências
npm install

# 3. Configurar variáveis de ambiente
cp .env.example .env
# Edite o .env com suas chaves

# 4. Descobrir IDs do Trello (execute uma única vez)
TRELLO_API_KEY=xxx TRELLO_TOKEN=xxx node src/utils/trelloSetup.js

# 5. Iniciar o bot
npm run dev
```

Ao iniciar pela primeira vez, um **QR Code** será exibido no terminal. Escaneie com o WhatsApp do número que será o bot.

---

## Configuração das variáveis (.env)

| Variável | Descrição |
|---|---|
| `WHATSAPP_GROUP_NAME` | Nome exato do grupo (case-sensitive) |
| `TRIGGER_TAG` | Tag de disparo (padrão: `#basecomunitariafernaodias`) |
| `ANTHROPIC_API_KEY` | Chave da API Anthropic |
| `TRELLO_API_KEY` | Chave da API Trello |
| `TRELLO_TOKEN` | Token de acesso Trello |
| `TRELLO_BOARD_ID` | ID do board no Trello |
| `TRELLO_LIST_TODO` | ID da lista "To Do" |
| `TRELLO_LIST_DO` | ID da lista "Do" |
| `TRELLO_LIST_DOING` | ID da lista "Doing" |
| `TRELLO_LIST_DONE` | ID da lista "Done" |

### Onde obter as chaves

- **Anthropic**: https://console.anthropic.com → API Keys
- **Trello API Key**: https://trello.com/power-ups/admin → seu Power-Up → API Key
- **Trello Token**: https://trello.com/1/authorize?expiration=never&scope=read,write&response_type=token&key=SUA_KEY
- **IDs do Trello**: execute `node src/utils/trelloSetup.js`

---

## Deploy com Docker (produção)

```bash
# No servidor
git clone https://github.com/SEU_USUARIO/bot-pm-fernaodias.git /opt/bot-pm-fernaodias
cd /opt/bot-pm-fernaodias
cp .env.example .env
# Configure o .env

docker compose up -d

# Ver logs em tempo real
docker compose logs -f
```

A sessão WhatsApp fica salva em `./session/` e os logs em `./logs/`.

---

## CI/CD com GitHub Actions

O pipeline automatiza:
1. **Lint e testes** — em todo PR e push na `main`
2. **Build Docker** — apenas na `main`
3. **Deploy SSH** — automaticamente após build bem-sucedido

### Secrets necessários no GitHub

Vá em **Settings → Secrets and variables → Actions** e adicione:

| Secret | Valor |
|---|---|
| `DOCKER_USERNAME` | Seu usuário Docker Hub |
| `DOCKER_PASSWORD` | Senha ou token Docker Hub |
| `SERVER_HOST` | IP ou domínio do servidor |
| `SERVER_USER` | Usuário SSH |
| `SERVER_SSH_KEY` | Chave privada SSH (conteúdo do `~/.ssh/id_rsa`) |
| `SERVER_PORT` | Porta SSH (padrão: 22) |

---

## Fluxo Trello

| Lista | Significado |
|---|---|
| 📋 **To Do** | Novo registro aguardando análise |
| 🔍 **Do** | Em análise pela PM |
| 🚔 **Doing** | Em atendimento ativo |
| ✅ **Done** | Ocorrência encerrada |

---

## Estrutura do projeto

```
bot-pm-fernaodias/
├── config/
│   └── index.js              # Configurações centralizadas
├── src/
│   ├── index.js              # Entrypoint
│   ├── handlers/
│   │   └── occurrenceHandler.js  # Orquestrador principal
│   ├── services/
│   │   ├── whatsapp.js       # Conexão Baileys
│   │   ├── validator.js      # Validação com Claude Haiku
│   │   └── trello.js         # API Trello
│   └── utils/
│       ├── logger.js         # Logger estruturado (pino)
│       └── trelloSetup.js    # Script auxiliar de configuração
├── .github/
│   └── workflows/
│       └── ci-cd.yml         # Pipeline CI/CD
├── .env.example
├── .gitignore
├── Dockerfile
├── docker-compose.yml
└── package.json
```

---

## Segurança

- A pasta `session/` contém chaves privadas da sessão WhatsApp — **nunca commite esta pasta**
- O arquivo `.env` está no `.gitignore` — **nunca commite suas chaves**
- O container roda com usuário não-root (`botpm`)
- Variáveis sensíveis no GitHub são armazenadas como Secrets criptografados

---

## Licença

Uso interno — Base Comunitária Fernão Dias / Polícia Militar de Minas Gerais.
