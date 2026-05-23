import axios from 'axios';
import FormData from 'form-data';
import { config } from '../../config/index.js';
import { logger } from '../utils/logger.js';

const { baseUrl, apiKey, token, lists } = config.trello;

/** Parâmetros de autenticação padrão */
const auth = { key: apiKey, token };

/**
 * Cria um card na lista "To Do" do Trello.
 * @param {object} data — dados validados da ocorrência
 * @returns {Promise<{id: string, shortUrl: string}>}
 */
export async function createCard(data) {
  const title = buildTitle(data);
  const desc  = buildDescription(data);

  const { data: card } = await axios.post(
    `${baseUrl}/cards`,
    {
      ...auth,
      idList:   lists.todo,
      name:     title,
      desc:     desc,
      pos:      'top',
      due:      null,
    }
  );

  logger.info({ cardId: card.id, title }, 'Card Trello criado');
  return { id: card.id, shortUrl: card.shortUrl };
}

/**
 * Adiciona um label de modalidade ao card.
 * @param {string} cardId
 * @param {string} modalidade
 */
export async function addLabel(cardId, modalidade) {
  const color = modalidadeToColor(modalidade);
  try {
    // Busca labels existentes no board
    const { data: labels } = await axios.get(
      `${baseUrl}/boards/${config.trello.boardId}/labels`,
      { params: auth }
    );

    let label = labels.find(l => l.name.toLowerCase() === modalidade.toLowerCase());

    // Cria o label se não existir
    if (!label) {
      const { data: newLabel } = await axios.post(`${baseUrl}/labels`, {
        ...auth,
        name:    modalidade.charAt(0).toUpperCase() + modalidade.slice(1),
        color,
        idBoard: config.trello.boardId,
      });
      label = newLabel;
    }

    await axios.post(`${baseUrl}/cards/${cardId}/idLabels`, {
      ...auth,
      value: label.id,
    });

    logger.info({ cardId, label: label.name }, 'Label adicionado');
  } catch (err) {
    // Label é opcional — não bloqueia o fluxo
    logger.warn({ err: err.message }, 'Falha ao adicionar label (não crítico)');
  }
}

/**
 * Anexa uma imagem ao card do Trello.
 * @param {string} cardId
 * @param {Buffer} imageBuffer
 * @param {string} mimeType — ex: 'image/jpeg'
 * @param {string} filename
 */
export async function attachImage(cardId, imageBuffer, mimeType, filename) {
  const form = new FormData();
  form.append('key',   apiKey);
  form.append('token', token);
  form.append('file',  imageBuffer, { filename, contentType: mimeType });

  await axios.post(`${baseUrl}/cards/${cardId}/attachments`, form, {
    headers: form.getHeaders(),
  });

  logger.info({ cardId, filename }, 'Imagem anexada ao card');
}

/**
 * Move um card para outra lista (ex: Do, Doing, Done).
 * @param {string} cardId
 * @param {'do'|'doing'|'done'} stage
 */
export async function moveCard(cardId, stage) {
  const idList = lists[stage];
  if (!idList) throw new Error(`Stage inválido: ${stage}`);

  await axios.put(`${baseUrl}/cards/${cardId}`, {
    ...auth,
    idList,
  });

  logger.info({ cardId, stage }, 'Card movido no Trello');
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function buildTitle(data) {
  const mod = data.modalidade.toUpperCase();
  return `[${mod}] — ${data.local} — ${data.dataHora}`;
}

function buildDescription(data) {
  return [
    `## Ocorrência — Base Comunitária Fernão Dias`,
    ``,
    `| Campo                     | Informação                   |`,
    `|---------------------------|------------------------------|`,
    `| **Data/Hora**             | ${data.dataHora}             |`,
    `| **Local**                 | ${data.local}                |`,
    `| **Modalidade**            | ${data.modalidade}           |`,
    `| **Nº BO**                 | ${data.numeroBo}             |`,
    `| **Enviado por**           | ${data.enviadoPor || 'n/d'}  |`,
    ``,
    data.observacoes ? `### Observações\n${data.observacoes}` : '',
    ``,
    `---`,
    `_Registrado automaticamente pelo Bot PM — Base Comunitária Fernão Dias_`,
  ].join('\n');
}

function modalidadeToColor(modalidade) {
  const map = {
    roubo:        'red',
    furto:        'orange',
    estelionato:  'yellow',
    vandalismo:   'purple',
    tráfico:      'black',
    trafico:      'black',
    'lesão corporal': 'red',
    perturbação:  'blue',
  };
  const key = modalidade.toLowerCase();
  return map[key] || 'green';
}
