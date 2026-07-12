import { Injectable, Logger } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import * as Brevo from '@getbrevo/brevo';
import { appConfig } from '~/configs';

@Injectable()
export class MailService {
    private readonly logger = new Logger(MailService.name);
    private transporter: nodemailer.Transporter | null = null;
    private brevoApi: Brevo.TransactionalEmailsApi | null = null;

    constructor() {
        const apiKey = process.env.BREVO_API_KEY || appConfig.mail.apiKey;
        const host = appConfig.mail.smtp.host || process.env.SMTP_HOST;
        const port = appConfig.mail.smtp.port || (process.env.SMTP_PORT ? Number.parseInt(process.env.SMTP_PORT, 10) : 587);
        const user = appConfig.mail.smtp.user || process.env.SMTP_USER;
        const pass = appConfig.mail.smtp.pass || process.env.SMTP_PASS;

        if (apiKey) {
            this.brevoApi = new Brevo.TransactionalEmailsApi();
            this.brevoApi.setApiKey(Brevo.TransactionalEmailsApiApiKeys.apiKey, apiKey);
            this.logger.log('MailService initialized with Brevo Legacy SDK');
        } else if (host && user && pass) {
            this.transporter = nodemailer.createTransport({
                host,
                port: Number(port),
                secure: Number(port) === 465,
                auth: {
                    user,
                    pass
                }
            });
            this.logger.log(`MailService initialized with SMTP host: ${host}`);
        } else {
            this.logger.warn('SMTP/Brevo credentials not configured. Emails will be logged to console.');
        }
    }

    async sendOtp(email: string, otp: string): Promise<string | null> {
        const senderEmail = process.env.BREVO_SENDER_EMAIL || appConfig.mail.smtp.from || 'support@lms-system.com';
        const senderName = process.env.BREVO_SENDER_NAME || 'LMS Support';
        const subject = 'Password Reset OTP';
        const htmlContent = `<h2>Your OTP is ${otp}</h2>`;
        const textContent = `Your OTP is ${otp}`;
        const isDev = appConfig.server.mode === 'development';

        if (this.brevoApi) {
            try {
                const response = await this.brevoApi.sendTransacEmail({
                    sender: { name: senderName, email: senderEmail },
                    to: [{ email }],
                    subject,
                    htmlContent
                });
                const messageId = response.body?.messageId || `brevo-sdk-${Date.now()}`;
                this.logger.log(`OTP sent via Brevo SDK to: ${email}. Message ID: ${messageId}`);
                return messageId;
            } catch (err: any) {
                this.logger.error(`Failed to send OTP via Brevo SDK to ${email}: ${err.message}`);
                if (!isDev) return null;
            }
        }

        if (this.transporter) {
            try {
                const info = await this.transporter.sendMail({
                    from: `"${senderName}" <${senderEmail}>`,
                    to: email,
                    subject,
                    text: textContent,
                    html: htmlContent
                });
                this.logger.log(`OTP sent via SMTP to: ${email}. Message ID: ${info.messageId}`);
                return info.messageId;
            } catch (err: any) {
                this.logger.error(`Failed to send OTP via SMTP to ${email}: ${err.message}`);
                if (!isDev) return null;
            }
        }

        const mockMsgId = `mock-otp-${Date.now()}`;
        this.logger.log('----------------- MOCK OTP EMAIL SENT -----------------');
        this.logger.log(`To: ${email}`);
        this.logger.log(`Subject: ${subject}`);
        this.logger.log(`OTP: ${otp}`);
        this.logger.log(`Message ID: ${mockMsgId}`);
        this.logger.log('----------------------------------------------------');
        return mockMsgId;
    }

    async sendNewPasswordMail(email: string, newPassword: string): Promise<string | null> {
        const senderEmail = process.env.BREVO_SENDER_EMAIL || appConfig.mail.smtp.from || 'support@lms-system.com';
        const senderName = process.env.BREVO_SENDER_NAME || 'LMS Support';
        const subject = 'LMS Account Password Reset';
        const textContent = `Hello,\n\nYour password has been successfully reset. Your new random password is: ${newPassword}\n\nPlease login and change your password immediately.\n\nRegards,\nLMS Support Team`;
        const htmlContent = `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
                <h2>LMS Password Reset</h2>
                <p>Hello,</p>
                <p>Your password has been successfully reset. Your new random password is:</p>
                <div style="background-color: #f3f4f6; padding: 15px; border-radius: 8px; font-size: 18px; font-weight: bold; font-family: monospace; display: inline-block; margin: 10px 0;">
                    ${newPassword}
                </div>
                <p>Please login and change your password immediately in your profile settings.</p>
                <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
                <p style="font-size: 12px; color: #777;">This is an automated email, please do not reply to it.</p>
            </div>
        `;
        const isDev = appConfig.server.mode === 'development';

        if (this.brevoApi) {
            try {
                const response = await this.brevoApi.sendTransacEmail({
                    sender: { name: senderName, email: senderEmail },
                    to: [{ email }],
                    subject,
                    htmlContent
                });
                return response.body?.messageId || `brevo-sdk-${Date.now()}`;
            } catch (err: any) {
                this.logger.error(`Failed to send password reset via Brevo SDK to ${email}: ${err.message}`);
                if (!isDev) return null;
            }
        }

        if (this.transporter) {
            try {
                const info = await this.transporter.sendMail({
                    from: `"${senderName}" <${senderEmail}>`,
                    to: email,
                    subject,
                    text: textContent,
                    html: htmlContent
                });
                return info.messageId;
            } catch (err: any) {
                this.logger.error(`Failed to send password reset via SMTP to ${email}: ${err.message}`);
                if (!isDev) return null;
            }
        }

        const mockMsgId = `mock-pass-${Date.now()}`;
        this.logger.log('----------------- MOCK PASSWORD RESET SENT -----------------');
        this.logger.log(`To: ${email}`);
        this.logger.log(`New Password: ${newPassword}`);
        this.logger.log(`Message ID: ${mockMsgId}`);
        this.logger.log('----------------------------------------------------');
        return mockMsgId;
    }
}
