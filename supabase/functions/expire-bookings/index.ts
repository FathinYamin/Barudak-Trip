// Supabase Edge Function: Release expired pending_payment seat reservations
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async () => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Supabase secrets not configured' }), { status: 503 });
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const nowIso = new Date().toISOString();

  const { data: expiredBookings, error } = await supabase
    .from('bookings')
    .select('id, schedule_id, participant_count')
    .eq('status', 'pending_payment')
    .lt('expires_at', nowIso);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  let released = 0;
  for (const booking of expiredBookings ?? []) {
    await supabase
      .from('bookings')
      .update({ status: 'expired', updated_at: nowIso })
      .eq('id', booking.id);

    const { data: schedule } = await supabase
      .from('trip_schedules')
      .select('reserved_seats')
      .eq('id', booking.schedule_id)
      .single();

    if (schedule) {
      await supabase
        .from('trip_schedules')
        .update({ reserved_seats: Math.max(0, schedule.reserved_seats - booking.participant_count) })
        .eq('id', booking.schedule_id);
      released += 1;
    }
  }

  return new Response(JSON.stringify({ ok: true, expiredCount: released }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
