import 'dotenv/config';

function required(key) {
  const val = process.env[key];
  if (!val) throw new Error(`Variável de ambiente obrigatória ausente: ${key}`);
  return val;
}

export const config = {
  app: {
    env: process.env.NODE_ENV || 'development',
    logLevel: process.env.LOG_LEVEL || 'info',
  },

  whatsapp: {
    groupName: required('WHATSAPP_GROUP_NAME'),
    triggerTag: required('TRIGGER_TAG'),
    botPhone: process.env.BOT_PHONE_NUMBER || '',
    sessionDir: './session',
  },

  anthropic: {
    apiKey: required('ANTHROPIC_API_KEY'),
    model: 'claude-haiku-4-5-20251001',
    maxTokens: 1024,
  },

  trello: {
    apiKey: required('TRELLO_API_KEY'),
    token: required('TRELLO_TOKEN'),
    boardId: required('TRELLO_BOARD_ID'),
    lists: {
      todo:  required('TRELLO_LIST_TODO'),
      do:    required('TRELLO_LIST_DO'),
      doing: required('TRELLO_LIST_DOING'),
      done:  required('TRELLO_LIST_DONE'),
    },
    baseUrl: 'https://api.trello.com/1',
  },

  messages: {
    success: '✅ Ocorrência registrada com sucesso e encaminhada para a Polícia Militar.\n\n📋 Card criado no Trello para acompanhamento.',
    invalidFormat: (errors) =>
      `⚠️ Sua mensagem não está no formato correto.\n\n` +
      `*Problemas encontrados:*\n${errors.map(e => `• ${e}`).join('\n')}\n\n` +
      `Por favor, reenvie no seguinte padrão:\n\n` +
      `*#basecomunitariafernaodias*\n` +
      `Data/Hora: DD/MM/AAAA HH:MM\n` +
      `Local: endereço completo ou ponto de referência\n` +
      `Modalidade: roubo | furto | estelionato | vandalismo...\n` +
      `Número do Boletim de Ocorrência: XXXX-XXXXXX ou "não registrado"\n` +
      `_(+ imagem anexada)_`,
    error: '❌ Erro interno ao processar sua mensagem. Tente novamente em instantes.',
  },
};
