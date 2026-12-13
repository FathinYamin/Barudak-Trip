import type { NotificationChannel, NotificationDeliveryStatus } from '../../src/types';

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_API_TOKEN?.trim() &&
    process.env.WHATSAPP_PHONE_NUMBER_ID?.trim()
  );
}

export function isEmailConfigured(): boolean {
  return Boolean(process.env.EMAIL_API_KEY?.trim());
}

export interface DispatchNotificationResult {
  status: NotificationDeliveryStatus;
  errorMessage?: string;
}

export async function dispatchNotification(params: {
  channel: NotificationChannel;
  recipient: string;
  subject: string;
  body: string;
  whatsappTemplateName?: string;
}): Promise<DispatchNotificationResult> {
  if (params.channel === 'in_app') {
    return { status: 'sent' };
  }

  if (params.channel === 'whatsapp') {
    if (!isWhatsAppConfigured()) {
      return {
        status: 'pending_configuration',
        errorMessage: 'WhatsApp Cloud API belum dikonfigurasi (WHATSAPP_API_TOKEN / WHATSAPP_PHONE_NUMBER_ID kosong).',
      };
    }
    const token = process.env.WHATSAPP_API_TOKEN!.trim();
    const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID!.trim();
    const version = process.env.WHATSAPP_API_VERSION?.trim() || 'v21.0';
    try {
      const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: params.recipient.replace(/[^0-9]/g, ''),
          type: params.whatsappTemplateName ? 'template' : 'text',
          ...(params.whatsappTemplateName
            ? {
                template: {
                  name: params.whatsappTemplateName,
                  language: { code: 'id' },
                },
              }
            : { text: { body: params.body } }),
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        return { status: 'failed', errorMessage: `WhatsApp API error ${res.status}: ${text.slice(0, 180)}` };
      }
      return { status: 'sent' };
    } catch (err) {
      return { status: 'failed', errorMessage: err instanceof Error ? err.message : 'Network error' };
    }
  }

  if (params.channel === 'email') {
    if (!isEmailConfigured()) {
      return {
        status: 'pending_configuration',
        errorMessage: 'Email provider belum dikonfigurasi (EMAIL_API_KEY kosong).',
      };
    }
    const apiKey = process.env.EMAIL_API_KEY!.trim();
    const from = process.env.EMAIL_FROM?.trim() || 'BARUDAK TRIP <noreply@barudaktrip.id>';
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: params.recipient,
          subject: params.subject,
          text: params.body,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        return { status: 'failed', errorMessage: `Email API error ${res.status}: ${text.slice(0, 180)}` };
      }
      return { status: 'sent' };
    } catch (err) {
      return { status: 'failed', errorMessage: err instanceof Error ? err.message : 'Network error' };
    }
  }

  return { status: 'failed', errorMessage: 'Unsupported notification channel.' };
}
