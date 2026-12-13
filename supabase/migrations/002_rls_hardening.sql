-- BARUDAK TRIP — Migration 002: Complete RLS Hardening across all remaining tables
-- Safe, non-destructive, idempotent migration.

ALTER TABLE public.trip_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referral_usages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.media_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;

-- Public read-only catalog & marketing content
DROP POLICY IF EXISTS "Public read trip images" ON public.trip_images;
CREATE POLICY "Public read trip images" ON public.trip_images FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read visible media" ON public.media_assets;
CREATE POLICY "Public read visible media" ON public.media_assets FOR SELECT USING (is_visible = TRUE OR public.has_role(auth.uid(), 'staff'));

DROP POLICY IF EXISTS "Public read visible testimonials" ON public.testimonials;
CREATE POLICY "Public read visible testimonials" ON public.testimonials FOR SELECT USING (is_visible = TRUE OR public.has_role(auth.uid(), 'staff'));

DROP POLICY IF EXISTS "Public read visible faqs" ON public.faqs;
CREATE POLICY "Public read visible faqs" ON public.faqs FOR SELECT USING (is_visible = TRUE OR public.has_role(auth.uid(), 'staff'));

DROP POLICY IF EXISTS "Public read emergency contacts" ON public.emergency_contacts;
CREATE POLICY "Public read emergency contacts" ON public.emergency_contacts FOR SELECT USING (TRUE);

-- Strict user-owned & admin-only operational policies
DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications" ON public.notifications FOR SELECT USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users read own referral codes" ON public.referral_codes;
CREATE POLICY "Users read own referral codes" ON public.referral_codes FOR SELECT USING (auth.uid() = owner_user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admin read webhook events" ON public.payment_webhook_events;
CREATE POLICY "Admin read webhook events" ON public.payment_webhook_events FOR SELECT USING (public.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admin manage promo codes" ON public.promo_codes;
CREATE POLICY "Admin manage promo codes" ON public.promo_codes FOR ALL USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admin manage promo redemptions" ON public.promo_redemptions;
CREATE POLICY "Admin manage promo redemptions" ON public.promo_redemptions FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admin manage notification templates" ON public.notification_templates;
CREATE POLICY "Admin manage notification templates" ON public.notification_templates FOR ALL USING (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admin read notification logs" ON public.notification_logs;
CREATE POLICY "Admin read notification logs" ON public.notification_logs FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
