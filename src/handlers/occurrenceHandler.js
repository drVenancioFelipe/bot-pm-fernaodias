import { validateOccurrence } from '../services/validator.js';
import { createCard, addLabel, attachImage } from '../services/trello.js';
import { config } from '../../config/index.js';
import { logger } from '../utils/logger.js';

/**
 * Processa uma mensagem de ocorrência recebida do WhatsApp.
 *
 * @param {object} params
 * @param {string}  params.text       — texto completo da mensagem
 * @param {boolean} params.hasMedia   — se há imagem anexada
 * @param {Buffer|null} params.mediaBuffer — buffer da imagem (se hasMedia)
 * @param {string}  params.mimeType   — mime type da imagem
 * @param {string}  params.senderName — nome/número do remetente
 * @param {Function} params.reply     — função async para responder no grupo
 */
export async function handleOccurrence({
  text,
  hasMedia,
  mediaBuffer,
  mimeType,
  senderName,
  reply,
}) {
  logger.info({ senderName, hasMedia }, 'Processando ocorrência');

  // 1. Validar com Claude Haiku
  let validation;
  try {
    validation = await validateOccurrence({ text, hasMedia, senderName });
  } catch (err) {
    logger.error({ err }, 'Erro na validação');
    await reply(config.messages.error);
    return;
  }

  // 2. Se inválido, responder com erros
  if (!validation.valido) {
    logger.info({ erros: validation.erros }, 'Mensagem inválida — solicitando correção');
    await reply(config.messages.invalidFormat(validation.erros));
    return;
  }

  // 3. Criar card no Trello
  let card;
  try {
    card = await createCard(validation);
  } catch (err) {
    logger.error({ err }, 'Erro ao criar card no Trello');
    await reply(config.messages.error);
    return;
  }

  // 4. Adicionar label de modalidade (não bloqueia)
  await addLabel(card.id, validation.modalidade);

  // 5. Anexar imagem se existir
  if (hasMedia && mediaBuffer) {
    try {
      const ext      = mimeType?.split('/')[1] || 'jpg';
      const filename = `ocorrencia_${Date.now()}.${ext}`;
      await attachImage(card.id, mediaBuffer, mimeType, filename);
    } catch (err) {
      logger.warn({ err }, 'Falha ao anexar imagem — card criado sem imagem');
    }
  }

  // 6. Confirmar no grupo
  const successMsg =
    config.messages.success +
    `\n\n🔗 Acompanhe: ${card.shortUrl}`;

  await reply(successMsg);
  logger.info({ cardId: card.id, senderName }, '✅ Ocorrência registrada com sucesso');
}
