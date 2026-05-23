import pino from 'pino';
import { config } from '../../config/index.js';

const transport = pino.transport({
  targets: [
    {
      target: 'pino-pretty',
      options: {
        colorize: true,
        translateTime: 'dd/mm/yyyy HH:MM:ss',
        ignore: 'pid,hostname',
      },
    },
    {
      target: 'pino/file',
      options: { destination: './logs/app.log', mkdir: true },
    },
  ],
});

export const logger = pino(
  {
    level: config.app.logLevel,
    base: { service: 'bot-pm-fernaodias' },
  },
  transport
);
