import {
  makeWASocket,
  useMultiFileAuthState,
  DisconnectReason,
  downloadMediaMessage,
  fetchLatestBaileysVersion,
  makeCacheableSignalKeyStore,
} from '@whiskeysockets/baileys';
import qrcode from 'qrcode-terminal';
import { Boom } from '@hapi/boom';
import { config } from '../../config/index.js';
import { logger } from '../utils/logger.js';
import { handleOccurrence } from '../handlers/occurrenceHandler.js';

const { triggerTag, groupName, sessionDir } = config.whatsapp;

/** Cache de JIDs de grupos já resolvidos (evita buscas repetidas) */
const groupJidCache = new Map();

/**
 * Inicia o bot WhatsApp com Baileys.
 * Gerencia QR code, reconexão automática e roteamento de mensagens.
 */
export async function startWhatsAppBot() {
  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
  const { version } = await fetchLatestBaileysVersion();

  logger.info({ version }, 'Iniciando Baileys');

  const sock = makeWASocket({
    version,
    auth: {
      creds: state.creds,
      keys: makeCacheableSignalKeyStore(state.keys, logger),
    },
    printQRInTerminal: false,
    logger: logger.child({ module: 'baileys' }),
    browser: ['Bot PM Fernão Dias', 'Chrome', '1.0.0'],
    syncFullHistory: false,
  });

  // ─── Autenticação ─────────────────────────────────────────────────────────

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', async ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      logger.info('📱 Escaneie o QR Code abaixo com o WhatsApp:');
      qrcode.generate(qr, { small: true });
    }

    if (connection === 'open') {
      logger.info('✅ WhatsApp conectado com sucesso!');
    }

    if (connection === 'close') {
      const code = new Boom(lastDisconnect?.error)?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;

      logger.warn({ code }, `Conexão encerrada. Reconectar: ${shouldReconnect}`);

      if (shouldReconnect) {
        logger.info('🔄 Reconectando em 5 segundos...');
        setTimeout(startWhatsAppBot, 5000);
      } else {
        logger.error('❌ Sessão encerrada (logout). Exclua a pasta ./session e reinicie.');
        process.exit(1);
      }
    }
  });

  // ─── Mensagens ────────────────────────────────────────────────────────────

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;

    for (const msg of messages) {
      await routeMessage(sock, msg);
    }
  });

  return sock;
}

// ─── Roteamento ───────────────────────────────────────────────────────────────

async function routeMessage(sock, msg) {
  try {
    // Ignorar mensagens próprias, status e mensagens sem conteúdo
    if (msg.key.fromMe) return;
    if (msg.key.remoteJid === 'status@broadcast') return;

    // Apenas grupos
    const jid = msg.key.remoteJid;
    if (!jid?.endsWith('@g.us')) return;

    // Verificar se é o grupo correto
    if (!(await isTargetGroup(sock, jid))) return;

    // Extrair texto
    const text = extractText(msg);
    if (!text) return;

    // Verificar tag de gatilho
    const normalizedText = text.toLowerCase().replace(/\s/g, '');
    if (!normalizedText.includes(triggerTag.toLowerCase())) return;

    logger.info({ jid, text: text.slice(0, 80) }, 'Tag detectada — processando');

    // Extrair dados do remetente
    const senderJid  = msg.key.participant || msg.key.remoteJid;
    const senderName = msg.pushName || senderJid.split('@')[0];

    // Verificar mídia
    const hasMedia = !!(
      msg.message?.imageMessage ||
      msg.message?.documentMessage
    );

    let mediaBuffer = null;
    let mimeType    = null;

    if (hasMedia) {
      try {
        mediaBuffer = await downloadMediaMessage(msg, 'buffer', {});
        mimeType    =
          msg.message?.imageMessage?.mimetype ||
          msg.message?.documentMessage?.mimetype ||
          'image/jpeg';
      } catch (err) {
        logger.warn({ err }, 'Falha ao baixar mídia');
      }
    }

    // Função de reply (cita a mensagem original)
    const reply = async (replyText) => {
      await sock.sendMessage(
        jid,
        { text: replyText },
        { quoted: msg }
      );
    };

    await handleOccurrence({
      text,
      hasMedia,
      mediaBuffer,
      mimeType,
      senderName,
      reply,
    });

  } catch (err) {
    logger.error({ err }, 'Erro ao processar mensagem');
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function isTargetGroup(sock, jid) {
  if (groupJidCache.has(jid)) return groupJidCache.get(jid);

  try {
    const meta    = await sock.groupMetadata(jid);
    const isMatch = meta.subject === groupName;
    groupJidCache.set(jid, isMatch);
    if (isMatch) logger.info({ subject: meta.subject }, 'Grupo alvo identificado');
    return isMatch;
  } catch {
    return false;
  }
}

function extractText(msg) {
  return (
    msg.message?.conversation ||
    msg.message?.extendedTextMessage?.text ||
    msg.message?.imageMessage?.caption ||
    msg.message?.documentMessage?.caption ||
    ''
  );
}
