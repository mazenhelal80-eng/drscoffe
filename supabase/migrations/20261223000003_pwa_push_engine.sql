-- ==============================================================================
-- DR's Coffee — Migration 8: Phase 2 PWA & Web Push Notification Engine
-- File: supabase/migrations/20261223000003_pwa_push_engine.sql
-- Description: Additive, idempotent schema for multi-device Web Push
--              subscriptions, notification records, per-device delivery logs,
--              click/close event tracking, and admin push analytics RPC.
--
-- IMPORTANT:
--   - Does NOT edit previous migrations.
--   - All new tables enable RLS with ZERO anon/authenticated policies
--     (strictly server-only via service_role).
--   - Designed to scale directly into Phase 3 Campaign Manager.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Create public.push_subscriptions (multi-device per customer, unique endpoint)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    endpoint TEXT NOT NULL UNIQUE,
    p256dh TEXT NOT NULL,
    auth TEXT NOT NULL,
    platform TEXT NULL CHECK (platform IS NULL OR platform IN ('android', 'ios', 'desktop', 'unknown')),
    browser TEXT NULL,
    device_label TEXT NULL,
    status TEXT NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'revoked', 'expired', 'failed')),
    failure_count INTEGER NOT NULL DEFAULT 0 CHECK (failure_count >= 0),
    last_success_at TIMESTAMPTZ NULL,
    last_failure_at TIMESTAMPTZ NULL,
    last_failure_reason TEXT NULL,
    revoked_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_customer_status
    ON public.push_subscriptions (customer_id, status);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_status_updated
    ON public.push_subscriptions (status, updated_at DESC);

DROP TRIGGER IF EXISTS trg_push_subscriptions_updated_at ON public.push_subscriptions;
CREATE TRIGGER trg_push_subscriptions_updated_at
    BEFORE UPDATE ON public.push_subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: strictly server-only via service_role.

-- ------------------------------------------------------------------------------
-- 2. Create public.notifications (test sends now; Phase 3 campaigns later)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_type TEXT NOT NULL DEFAULT 'test'
        CHECK (notification_type IN ('test', 'welcome', 'offer', 'order_update', 'campaign')),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    target_url TEXT NOT NULL DEFAULT '/',
    icon_url TEXT NULL,
    badge_url TEXT NULL,
    image_url TEXT NULL,
    created_by_user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
    target_customer_id UUID NULL REFERENCES public.customers(id) ON DELETE SET NULL,
    idempotency_key TEXT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'processing', 'completed', 'failed')),
    total_targets INTEGER NOT NULL DEFAULT 0 CHECK (total_targets >= 0),
    accepted_count INTEGER NOT NULL DEFAULT 0 CHECK (accepted_count >= 0),
    failed_count INTEGER NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at
    ON public.notifications (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_target_customer
    ON public.notifications (target_customer_id, created_at DESC)
    WHERE target_customer_id IS NOT NULL;

DROP TRIGGER IF EXISTS trg_notifications_updated_at ON public.notifications;
CREATE TRIGGER trg_notifications_updated_at
    BEFORE UPDATE ON public.notifications
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: strictly server-only via service_role.

-- ------------------------------------------------------------------------------
-- 3. Create public.notification_deliveries (per-device independent attempt log)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notification_deliveries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID NOT NULL REFERENCES public.notifications(id) ON DELETE CASCADE,
    subscription_id UUID NOT NULL REFERENCES public.push_subscriptions(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'queued'
        CHECK (status IN ('queued', 'attempted', 'accepted', 'failed', 'clicked', 'closed')),
    http_status INTEGER NULL,
    error_code TEXT NULL,
    error_message TEXT NULL,
    attempted_at TIMESTAMPTZ NULL,
    accepted_at TIMESTAMPTZ NULL,
    clicked_at TIMESTAMPTZ NULL,
    closed_at TIMESTAMPTZ NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_delivery_notification_subscription UNIQUE (notification_id, subscription_id)
);

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_notif_status
    ON public.notification_deliveries (notification_id, status);

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_customer_created
    ON public.notification_deliveries (customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notification_deliveries_sub_status
    ON public.notification_deliveries (subscription_id, status);

DROP TRIGGER IF EXISTS trg_notification_deliveries_updated_at ON public.notification_deliveries;
CREATE TRIGGER trg_notification_deliveries_updated_at
    BEFORE UPDATE ON public.notification_deliveries
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.notification_deliveries ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: strictly server-only via service_role.

-- ------------------------------------------------------------------------------
-- 4. RPC: upsert_push_subscription_v1 (concurrency-safe, duplicate-safe)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.upsert_push_subscription_v1(
    p_customer_id UUID,
    p_endpoint TEXT,
    p_p256dh TEXT,
    p_auth TEXT,
    p_platform TEXT DEFAULT 'unknown',
    p_browser TEXT DEFAULT NULL,
    p_device_label TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_now TIMESTAMPTZ := now();
    v_endpoint TEXT := trim(COALESCE(p_endpoint, ''));
    v_p256dh TEXT := trim(COALESCE(p_p256dh, ''));
    v_auth TEXT := trim(COALESCE(p_auth, ''));
    v_platform TEXT := CASE
        WHEN p_platform IN ('android', 'ios', 'desktop', 'unknown') THEN p_platform
        ELSE 'unknown'
    END;
    v_browser TEXT := NULLIF(left(trim(COALESCE(p_browser, '')), 40), '');
    v_label TEXT := NULLIF(left(trim(COALESCE(p_device_label, '')), 80), '');
    v_row RECORD;
BEGIN
    IF p_customer_id IS NULL THEN
        RAISE EXCEPTION 'INVALID_CUSTOMER' USING ERRCODE = '22000';
    END IF;

    IF length(v_endpoint) < 20 OR length(v_endpoint) > 2048 OR NOT (v_endpoint ~ '^https://') THEN
        RAISE EXCEPTION 'INVALID_ENDPOINT' USING ERRCODE = '22000';
    END IF;

    IF length(v_p256dh) < 16 OR length(v_auth) < 8 THEN
        RAISE EXCEPTION 'INVALID_KEYS' USING ERRCODE = '22000';
    END IF;

    -- Confirm customer exists and is active
    IF NOT EXISTS (
        SELECT 1 FROM public.customers
        WHERE id = p_customer_id AND deleted_at IS NULL
    ) THEN
        RAISE EXCEPTION 'CUSTOMER_NOT_FOUND' USING ERRCODE = 'P0002';
    END IF;

    INSERT INTO public.push_subscriptions (
        customer_id,
        endpoint,
        p256dh,
        auth,
        platform,
        browser,
        device_label,
        status,
        failure_count,
        revoked_at,
        updated_at
    )
    VALUES (
        p_customer_id,
        v_endpoint,
        v_p256dh,
        v_auth,
        v_platform,
        v_browser,
        v_label,
        'active',
        0,
        NULL,
        v_now
    )
    ON CONFLICT (endpoint) DO UPDATE
    SET customer_id = EXCLUDED.customer_id,
        p256dh = EXCLUDED.p256dh,
        auth = EXCLUDED.auth,
        platform = EXCLUDED.platform,
        browser = COALESCE(EXCLUDED.browser, public.push_subscriptions.browser),
        device_label = COALESCE(EXCLUDED.device_label, public.push_subscriptions.device_label),
        status = 'active',
        failure_count = 0,
        last_failure_reason = NULL,
        revoked_at = NULL,
        updated_at = v_now
    RETURNING id, customer_id, platform, browser, device_label, status, created_at, updated_at
    INTO v_row;

    RETURN jsonb_build_object(
        'id', v_row.id,
        'platform', v_row.platform,
        'browser', v_row.browser,
        'deviceLabel', v_row.device_label,
        'status', v_row.status,
        'createdAt', v_row.created_at,
        'updatedAt', v_row.updated_at
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.upsert_push_subscription_v1(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_push_subscription_v1(UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- ------------------------------------------------------------------------------
-- 5. RPC: get_push_admin_stats_v1 (privacy-safe SQL aggregation, zero secrets)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_push_admin_stats_v1()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_customers_with_push BIGINT := 0;
    v_active_subs BIGINT := 0;
    v_total_devices BIGINT := 0;
    v_invalid_subs BIGINT := 0;

    v_queued BIGINT := 0;
    v_attempted BIGINT := 0;
    v_accepted BIGINT := 0;
    v_failed BIGINT := 0;
    v_clicked BIGINT := 0;
    v_closed BIGINT := 0;
BEGIN
    SELECT
        COUNT(DISTINCT customer_id) FILTER (WHERE status = 'active'),
        COUNT(*) FILTER (WHERE status = 'active'),
        COUNT(*),
        COUNT(*) FILTER (WHERE status IN ('expired', 'failed', 'revoked'))
    INTO v_customers_with_push, v_active_subs, v_total_devices, v_invalid_subs
    FROM public.push_subscriptions;

    SELECT
        COUNT(*) FILTER (WHERE status = 'queued'),
        COUNT(*) FILTER (WHERE attempted_at IS NOT NULL),
        COUNT(*) FILTER (WHERE accepted_at IS NOT NULL),
        COUNT(*) FILTER (WHERE status = 'failed'),
        COUNT(*) FILTER (WHERE clicked_at IS NOT NULL),
        COUNT(*) FILTER (WHERE closed_at IS NOT NULL)
    INTO v_queued, v_attempted, v_accepted, v_failed, v_clicked, v_closed
    FROM public.notification_deliveries;

    RETURN jsonb_build_object(
        'subscriptions', jsonb_build_object(
            'customersWithPush', v_customers_with_push,
            'activeSubscriptions', v_active_subs,
            'totalDevices', v_total_devices,
            'invalidSubscriptions', v_invalid_subs
        ),
        'deliveries', jsonb_build_object(
            'queued', v_queued,
            'attempted', v_attempted,
            'accepted', v_accepted,
            'failed', v_failed,
            'clicked', v_clicked,
            'closed', v_closed
        )
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_push_admin_stats_v1() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_push_admin_stats_v1() TO service_role;
