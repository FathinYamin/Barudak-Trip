// Supabase Edge Function: Automated WhatsApp Cloud API & Transactional Email Dispatcher
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const { channel, recipient, subject, body, templateName, templateParams } = await req.json();

  if (channel === 'whatsapp') {
    const token = Deno.env.get('WHATSAPP_API_TOKEN');
    const phoneNumberId = Deno.env.get('WHATSAPP_PHONE_NUMBER_ID');
    const version = Deno.env.get('WHATSAPP_API_VERSION') ?? 'v21.0';

    if (!token || !phoneNumberId) {
      return new Response(JSON.stringify({ status: 'pending_configuration', message: 'WhatsApp Cloud API credentials missing.' }), { status: 200 });
    }

    const res = await fetch(`https://graph.facebook.com/${version}/${phoneNumberId}/messages`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient,
        type: templateName ? 'template' : 'text',
        ...(templateName
          ? { template: { name: templateName, language: { code: 'id' }, components: templateParams || [] } }
          : { text: { body } }),
      }),
    });

    const data = await res.json();
    return new Response(JSON.stringify({ status: res.ok ? 'sent' : 'failed', provider: data }), { status: res.ok ? 200 : 502 });
  }

  if (channel === 'email') {
    const emailApiKey = Deno.env.get('EMAIL_API_KEY');
    const emailFrom = Deno.env.get('EMAIL_FROM') ?? 'BARUDAK TRIP <noreply@barudaktrip.id>';

    if (!emailApiKey) {
      return new Response(JSON.stringify({ status: 'pending_configuration', message: 'Transactional email API key missing.' }), { status: 200 });
    }

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${emailApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: emailFrom, to: recipient, subject, text: body }),
    });

    const data = await res.json();
    return new Response(JSON.stringify({ status: res.ok ? 'sent' : 'failed', provider: data }), { status: res.ok ? 200 : 502 });
  }

  return new Response(JSON.stringify({ error: 'Unsupported channel' }), { status: 400 });
});
