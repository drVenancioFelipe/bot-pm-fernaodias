import 'dotenv/config';
import { startWhatsAppBot } from './services/whatsapp.js';
import { logger } from './utils/logger.js';

logger.info('🚔 Bot PM — Base Comunitária Fernão Dias iniciando...');

// Captura erros não tratados para evitar crash silencioso
process.on('uncaughtException',  (err) => logger.fatal({ err }, 'uncaughtException'));
process.on('unhandledRejection', (err) => logger.fatal({ err }, 'unhandledRejection'));

await startWhatsAppBot();
