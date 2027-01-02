import type { Provider } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { ENV } from '../../config/env';
import { MAILER, type Mailer } from './mail.port';
import { SmtpMailer } from './mail.smtp';

const ABSENT: Mailer = { isSet: false, send: async () => false };

export const mailProvider: Provider = {
  provide: MAILER,
  useFactory: (logger: PinoLogger): Mailer => {
    const { MAIL_SMTP_URL: url, MAIL_FROM: from } = ENV;
    if (url !== undefined && from !== undefined) return new SmtpMailer(url, from, logger);
    logger.warn('No mail service configured: nothing is sent, and the screens show links to copy.');
    return ABSENT;
  },
  inject: [PinoLogger],
};
