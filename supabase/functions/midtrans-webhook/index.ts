// Supabase Edge Function: Midtrans Payment Notification Webhook
// Verifies SHA-512 signature strictly using server-side MIDTRANS_SERVER_KEY env var.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function sha512Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-512', data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  const serverKey = Deno.env.get('MIDTRANS_SERVER_KEY');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!serverKey || !supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Integration secrets not configured' }), { status: 503 });
  }

  const body = await req.json();
  const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status } = body;

  if (!order_id || !status_code || !gross_amount || !signature_key) {
    return new Response(JSON.stringify({ error: 'Missing required webhook fields' }), { status: 400 });
  }

  const expectedSignature = await sha512Hex(`${order_id}${status_code}${gross_amount}${serverKey}`);
  const signatureVerified = expectedSignature === String(signature_key).toLowerCase();

  if (!signatureVerified) {
    return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 403 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const idempotencyHash = await sha512Hex(`${order_id}:${status_code}:${transaction_status}:${gross_amount}`);

  const { data: existing } = await supabase
    .from('payment_webhook_events')
    .select('id')
    .eq('idempotency_hash', idempotencyHash)
    .maybeSingle();

  if (existing) {
    return new Response(JSON.stringify({ ok: true, idempotent: true }), { status: 200 });
  }

  await supabase.from('payment_webhook_events').insert({
    order_id,
    status_code,
    transaction_status,
    signature_verified: true,
    idempotency_hash: idempotencyHash,
    payload: body,
  });

  const isPaid =
    transaction_status === 'settlement' ||
    (transaction_status === 'capture' && fraud_status === 'accept');

  if (isPaid) {
    const { data: payment } = await supabase
      .from('payments')
      .update({ status: transaction_status, updated_at: new Date().toISOString() })
      .eq('order_id', order_id)
      .select('booking_id')
      .single();

    if (payment?.booking_id) {
      await supabase
        .from('bookings')
        .update({ status: 'confirmed', updated_at: new Date().toISOString() })
        .eq('id', payment.booking_id);
    }
  }

  return new Response(JSON.stringify({ ok: true, verified: true, paid: isPaid }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
