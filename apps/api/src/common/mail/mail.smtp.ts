import type { PinoLogger } from 'nestjs-pino';
import { createTransport, type Transporter } from 'nodemailer';
import type { Mail, Mailer } from './mail.port';

/** The person waits for the answer, so a service that says nothing is given up soon. */
const WAIT_MS = 8_000;

const ENTITIES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const plain = (text: string) => text.replace(/[&<>"']/g, (sign) => ENTITIES[sign] ?? sign);

/** Nothing but words and a link: it reads the same in every mail program, light or dark. */
function htmlOf({ subject, lines, link, written }: Mail): string {
  const said = lines.map((line) => `<p>${plain(line)}</p>`).join('');
  return (
    `<!doctype html><html lang="${plain(written.language)}" dir="${written.dir}">` +
    `<head><meta charset="utf-8"><title>${plain(subject)}</title></head>` +
    `<body style="font-family:system-ui,sans-serif;line-height:1.5">${said}` +
    `<p><a href="${plain(link.url)}"><strong>${plain(link.label)}</strong></a></p></body></html>`
  );
}

/** Any mail service that speaks SMTP; which one is its address in the settings. */
export class SmtpMailer implements Mailer {
  readonly isSet = true;
  private readonly transport: Transporter;

  constructor(
    url: string,
    private readonly from: string,
    private readonly logger: PinoLogger,
  ) {
    this.transport = createTransport({
      url,
      connectionTimeout: WAIT_MS,
      greetingTimeout: WAIT_MS,
      socketTimeout: WAIT_MS,
    });
  }

  async send(mail: Mail): Promise<boolean> {
    try {
      await this.transport.sendMail({
        from: this.from,
        to: mail.to,
        subject: mail.subject,
        text: [...mail.lines, `${mail.link.label}: ${mail.link.url}`].join('\n\n'),
        html: htmlOf(mail),
      });
      return true;
    } catch (error) {
      // Its code alone: the service's own words name the address.
      const code = (error as { code?: unknown }).code;
      this.logger.warn({ code: typeof code === 'string' ? code : 'unknown' }, 'a mail did not go');
      return false;
    }
  }
}
