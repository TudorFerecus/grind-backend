import { Resend } from 'resend';
import { env } from '../../config/env';

/**
 * Service to handle transactional email sending via Resend
 */
class MailService {
  private resend: Resend | null = null;

  constructor() {
    if (env.RESEND_API_KEY) {
      this.resend = new Resend(env.RESEND_API_KEY);
    } else {
      console.warn('⚠️ RESEND_API_KEY is not set. Verification links will be printed to console only.');
    }
  }

  /**
   * Send a verification email to a registered user
   */
  async sendVerificationEmail(to: string, name: string, token: string): Promise<boolean> {
    const frontendUrl = env.CORS_ORIGIN || 'http://localhost:5173';
    const verifyLink = `${frontendUrl}/verify-email?token=${token}`;

    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Confirmă Contul Forge3D</title>
        <style>
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #f7f7f8;
            margin: 0;
            padding: 0;
            color: #1e1e24;
          }
          .container {
            max-width: 600px;
            margin: 40px auto;
            background-color: #ffffff;
            border-radius: 24px;
            padding: 40px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.05);
            border: 1px border #e5e7eb;
          }
          .logo {
            font-weight: 800;
            font-size: 24px;
            color: #d946ef; /* primary color / magenta */
            text-align: center;
            margin-bottom: 24px;
            letter-spacing: -0.5px;
          }
          h1 {
            font-size: 22px;
            font-weight: 700;
            text-align: center;
            margin-bottom: 8px;
            color: #0f172a;
          }
          p {
            font-size: 15px;
            line-height: 1.6;
            color: #475569;
            margin-bottom: 24px;
            text-align: center;
          }
          .btn-container {
            text-align: center;
            margin: 32px 0;
          }
          .btn {
            background-color: #d946ef;
            color: #ffffff !important;
            text-decoration: none;
            padding: 14px 32px;
            border-radius: 14px;
            font-weight: 700;
            font-size: 15px;
            display: inline-block;
            box-shadow: 0 10px 15px -3px rgba(217, 70, 239, 0.3);
            transition: all 0.2s ease;
          }
          .footer {
            font-size: 12px;
            color: #94a3b8;
            text-align: center;
            margin-top: 40px;
            border-top: 1px solid #f1f5f9;
            padding-top: 24px;
          }
          .link-fallback {
            word-break: break-all;
            font-size: 12px;
            color: #94a3b8;
            background-color: #f8fafc;
            padding: 12px;
            border-radius: 8px;
            margin-top: 16px;
          }
        </style>
      </head>
      <body>
        <div className="container">
          <div className="logo">Forge3D</div>
          <h1>Bun venit la Forge3D, ${name}!</h1>
          <p>
            Ne bucurăm să te avem alături! Pentru a-ți activa complet contul și a putea plasa comenzi sau salva proiecte personalizate, te rugăm să confirmi adresa de e-mail printr-un simplu click pe butonul de mai jos.
          </p>
          <div className="btn-container">
            <a href="${verifyLink}" class="btn" target="_blank">Confirmă Adresa de E-mail</a>
          </div>
          <p style="font-size: 13px; color: #64748b; margin-bottom: 0;">
            Link-ul este valabil timp de 24 de ore. Dacă nu ai creat tu acest cont, te rugăm să ignori acest e-mail.
          </p>
          <div className="footer">
            © ${new Date().getFullYear()} Forge3D. Toate drepturile rezervate.<br>
            Dacă butonul nu funcționează, accesează următorul link în browser:<br>
            <div class="link-fallback">${verifyLink}</div>
          </div>
        </div>
      </body>
      </html>
    `;

    console.log(`\n📬 [EMAIL VERIFICATION LINK FOR ${to}]:`);
    console.log(`🔗 ${verifyLink}\n`);

    if (!this.resend) {
      // Return true to pretend it worked so development isn't blocked
      return true;
    }

    try {
      await this.resend.emails.send({
        from: env.RESEND_FROM_EMAIL,
        to: to,
        subject: 'Confirmă adresa de e-mail pe Forge3D',
        html: htmlContent,
      });
      return true;
    } catch (err) {
      console.error('❌ Failed to send email via Resend:', err);
      return false;
    }
  }
}

export const mailService = new MailService();
