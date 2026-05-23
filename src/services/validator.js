import Anthropic from '@anthropic-ai/sdk';
import { config } from '../../config/index.js';
import { logger } from '../utils/logger.js';

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

const SYSTEM_PROMPT = `Você é um validador de ocorrências de segurança pública para a Base Comunitária Fernão Dias.

Analise a mensagem recebida e extraia os dados estruturados. Responda APENAS com um objeto JSON, sem markdown, sem texto extra.

Campos obrigatórios:
- dataHora: string no formato "DD/MM/AAAA HH:MM" (deve ser uma data/hora válida)
- local: string com endereço ou ponto de referência (mínimo 5 caracteres)
- modalidade: string descrevendo o tipo de ocorrência (roubo, furto, estelionato, vandalismo, etc.)
- numeroBo: string com o número do BO ou "não registrado"
- temImagem: boolean indicando se há imagem/evidência fotográfica anexada
- enviadoPor: string com o nome/número do remetente se disponível
- observacoes: string com qualquer texto adicional (pode ser "")
- erros: array de strings descrevendo campos ausentes ou inválidos (vazio se tudo ok)
- valido: boolean — true somente se TODOS os campos obrigatórios estiverem presentes e corretos E temImagem for true

Exemplos de erros a reportar (em português):
- "Data/Hora ausente ou em formato inválido. Use DD/MM/AAAA HH:MM"
- "Campo Local ausente ou muito vago"
- "Campo Modalidade ausente ou inválido"
- "Número do Boletim de Ocorrência ausente"
- "Imagem/evidência fotográfica não encontrada — anexe uma foto à mensagem"

Responda apenas com o JSON, sem blocos de código.`;

/**
 * Valida e extrai dados de uma mensagem de ocorrência usando Claude Haiku.
 * @param {object} params
 * @param {string} params.text — texto da mensagem
 * @param {boolean} params.hasMedia — se a mensagem tem mídia (imagem) anexada
 * @param {string} params.senderName — nome/número do remetente
 * @returns {Promise<ValidationResult>}
 */
export async function validateOccurrence({ text, hasMedia, senderName }) {
  const augmentedText =
    `Remetente: ${senderName}\n` +
    `Imagem anexada: ${hasMedia ? 'SIM' : 'NÃO'}\n` +
    `---\n` +
    text;

  try {
    const response = await client.messages.create({
      model: config.anthropic.model,
      max_tokens: config.anthropic.maxTokens,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: augmentedText }],
    });

    const raw = response.content
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('');

    const clean = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);

    logger.info({ parsed }, 'Validação Claude concluída');
    return parsed;

  } catch (err) {
    logger.error({ err }, 'Erro na validação com Claude');
    throw new Error('Falha na validação com IA: ' + err.message);
  }
}
