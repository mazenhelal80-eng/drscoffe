-- ==============================================================================
-- DR's Coffee — Migration 9: Phase 3 Growth Intelligence & Smart Push Campaigns
-- File: supabase/migrations/20261223000004_phase3_campaigns_intelligence.sql
-- Description: Additive, idempotent schema for Smart Push Campaigns, verifiable
--              campaign order attribution, atomic worker campaign claiming, and
--              Africa/Cairo SQL Growth Intelligence RPC (v2).
--
-- IMPORTANT:
--   - Strictly additive. Does NOT edit previous migrations.
--   - All new tables enable RLS with ZERO anon/authenticated policies
--     (strictly server-only via service_role).
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Create public.campaigns
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    goal TEXT NOT NULL DEFAULT 'custom'
        CHECK (goal IN (
            'new_offer',
            'returning_customers',
            'offer_reminder',
            'new_product',
            'increase_visits',
            'reactivate_inactive',
            'seasonal',
            'custom'
        )),
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN (
            'draft',
            'scheduled',
            'queued',
            'sending',
            'completed',
            'partially_failed',
            'failed',
            'cancelled'
        )),
    segment_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
    segment_logic TEXT NOT NULL DEFAULT 'AND' CHECK (segment_logic IN ('AND', 'OR')),
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    target_url TEXT NOT NULL DEFAULT '/',
    image_url TEXT NULL,
    cta_label TEXT NULL,
    scheduled_at TIMESTAMPTZ NULL,
    started_at TIMESTAMPTZ NULL,
    completed_at TIMESTAMPTZ NULL,
    cancelled_at TIMESTAMPTZ NULL,
    created_by_user_id UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
    notification_id UUID NULL REFERENCES public.notifications(id) ON DELETE SET NULL,
    idempotency_key TEXT NULL UNIQUE,
    worker_lock_id TEXT NULL,
    worker_locked_at TIMESTAMPTZ NULL,
    targeted_customers_count INTEGER NOT NULL DEFAULT 0 CHECK (targeted_customers_count >= 0),
    eligible_subscriptions_count INTEGER NOT NULL DEFAULT 0 CHECK (eligible_subscriptions_count >= 0),
    accepted_count INTEGER NOT NULL DEFAULT 0 CHECK (accepted_count >= 0),
    failed_count INTEGER NOT NULL DEFAULT 0 CHECK (failed_count >= 0),
    clicked_count INTEGER NOT NULL DEFAULT 0 CHECK (clicked_count >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaigns_status_scheduled
    ON public.campaigns (status, scheduled_at ASC)
    WHERE status IN ('scheduled', 'queued', 'sending');

CREATE INDEX IF NOT EXISTS idx_campaigns_created_at
    ON public.campaigns (created_at DESC);

DROP TRIGGER IF EXISTS trg_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER trg_campaigns_updated_at
    BEFORE UPDATE ON public.campaigns
    FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
-- No anon/authenticated policies: strictly server-only via service_role.

-- ------------------------------------------------------------------------------
-- 2. Extend public.notifications with campaign_id
-- ------------------------------------------------------------------------------
ALTER TABLE public.notifications
    ADD COLUMN IF NOT EXISTS campaign_id UUID NULL REFERENCES public.campaigns(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_campaign_id
    ON public.notifications (campaign_id)
    WHERE campaign_id IS NOT NULL;

-- ------------------------------------------------------------------------------
-- 3. Extend public.orders with verifiable campaign/notification attribution
-- ------------------------------------------------------------------------------
ALTER TABLE public.orders
    ADD COLUMN IF NOT EXISTS attributed_campaign_id UUID NULL REFERENCES public.campaigns(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS attributed_notification_id UUID NULL REFERENCES public.notifications(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS attributed_delivery_id UUID NULL REFERENCES public.notification_deliveries(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS attributed_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_orders_attributed_campaign
    ON public.orders (attributed_campaign_id, created_at DESC)
    WHERE attributed_campaign_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_orders_attributed_notification
    ON public.orders (attributed_notification_id)
    WHERE attributed_notification_id IS NOT NULL;

-- ------------------------------------------------------------------------------
-- 4. RPC: claim_due_campaigns_v1 (atomic FOR UPDATE SKIP LOCKED worker claim)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.claim_due_campaigns_v1(
    p_worker_id TEXT,
    p_limit INTEGER DEFAULT 5,
    p_lock_timeout_minutes INTEGER DEFAULT 15
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_now TIMESTAMPTZ := now();
    v_limit INTEGER := GREATEST(1, LEAST(COALESCE(p_limit, 5), 20));
    v_stale_cutoff TIMESTAMPTZ := v_now - make_interval(mins => GREATEST(5, COALESCE(p_lock_timeout_minutes, 15)));
    v_claimed_ids JSONB := '[]'::jsonb;
BEGIN
    IF p_worker_id IS NULL OR length(trim(p_worker_id)) < 3 THEN
        RAISE EXCEPTION 'INVALID_WORKER_ID' USING ERRCODE = '22000';
    END IF;

    WITH due AS (
        SELECT id
        FROM public.campaigns
        WHERE (
            status IN ('scheduled', 'queued')
            AND (scheduled_at IS NULL OR scheduled_at <= v_now)
        ) OR (
            status = 'sending'
            AND worker_locked_at IS NOT NULL
            AND worker_locked_at < v_stale_cutoff
        )
        ORDER BY COALESCE(scheduled_at, created_at) ASC
        LIMIT v_limit
        FOR UPDATE SKIP LOCKED
    ),
    updated AS (
        UPDATE public.campaigns c
        SET status = 'sending',
            worker_lock_id = trim(p_worker_id),
            worker_locked_at = v_now,
            started_at = COALESCE(c.started_at, v_now),
            updated_at = v_now
        FROM due
        WHERE c.id = due.id
        RETURNING c.id
    )
    SELECT COALESCE(jsonb_agg(id), '[]'::jsonb)
    INTO v_claimed_ids
    FROM updated;

    RETURN v_claimed_ids;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.claim_due_campaigns_v1(TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_due_campaigns_v1(TEXT, INTEGER, INTEGER) TO service_role;

-- ------------------------------------------------------------------------------
-- 5. RPC: get_growth_intelligence_v2 (Africa/Cairo SQL Business Intelligence)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_growth_intelligence_v2(
    p_start TIMESTAMPTZ,
    p_end TIMESTAMPTZ,
    p_prev_start TIMESTAMPTZ,
    p_prev_end TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_start TIMESTAMPTZ := COALESCE(p_start, now() - interval '30 days');
    v_end TIMESTAMPTZ := COALESCE(p_end, now());
    v_prev_start TIMESTAMPTZ := COALESCE(p_prev_start, v_start - (v_end - v_start));
    v_prev_end TIMESTAMPTZ := COALESCE(p_prev_end, v_start);

    -- Current traffic
    v_page_views BIGINT := 0;
    v_sessions BIGINT := 0;
    v_unique_visitors BIGINT := 0;
    v_returning_visitors BIGINT := 0;
    v_welcome_shown BIGINT := 0;
    v_welcome_dismissed BIGINT := 0;

    -- Previous traffic
    v_prev_page_views BIGINT := 0;
    v_prev_sessions BIGINT := 0;
    v_prev_unique_visitors BIGINT := 0;
    v_prev_returning_visitors BIGINT := 0;

    -- Customers (strictly from public.customers + orders + push_subscriptions)
    v_total_customers BIGINT := 0;
    v_total_registered BIGINT := 0;
    v_order_only_customers BIGINT := 0;
    v_new_registered BIGINT := 0;
    v_prev_new_registered BIGINT := 0;
    v_customers_with_orders BIGINT := 0;
    v_registered_with_orders BIGINT := 0;
    v_registered_without_orders BIGINT := 0;
    v_returning_customers BIGINT := 0;
    v_push_enabled_customers BIGINT := 0;
    v_registered_without_push BIGINT := 0;
    v_registered_visitors_in_period BIGINT := 0;
    v_prev_registered_visitors BIGINT := 0;
    v_conversion_rate NUMERIC(6, 1) := 0;
    v_prev_conversion_rate NUMERIC(6, 1) := 0;

    -- Orders & Revenue (non-cancelled)
    v_period_orders BIGINT := 0;
    v_prev_period_orders BIGINT := 0;
    v_period_revenue NUMERIC(12, 2) := 0;
    v_prev_period_revenue NUMERIC(12, 2) := 0;
    v_all_time_orders BIGINT := 0;
    v_all_time_revenue NUMERIC(12, 2) := 0;
    v_attr_orders BIGINT := 0;
    v_attr_revenue NUMERIC(12, 2) := 0;

    -- Coupons
    v_coupons_issued BIGINT := 0;
    v_coupons_active BIGINT := 0;
    v_coupons_reserved BIGINT := 0;
    v_coupons_redeemed BIGINT := 0;
    v_coupons_expired BIGINT := 0;
    v_coupons_revoked BIGINT := 0;

    -- Marketing & Push
    v_campaigns_sent BIGINT := 0;
    v_active_push_subs BIGINT := 0;
    v_del_queued BIGINT := 0;
    v_del_attempted BIGINT := 0;
    v_del_accepted BIGINT := 0;
    v_del_failed BIGINT := 0;
    v_del_clicked BIGINT := 0;
    v_del_closed BIGINT := 0;
    v_click_rate NUMERIC(6, 1) := 0;

    v_daily JSONB := '[]'::jsonb;
BEGIN
    -- 1. Traffic (current period)
    SELECT
        COUNT(*) FILTER (WHERE event_type = 'page_view'),
        COUNT(DISTINCT session_id) FILTER (WHERE event_type IN ('visit_start', 'page_view')),
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type IN ('visit_start', 'page_view')),
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type IN ('visit_start', 'page_view') AND is_returning_visitor = true),
        COUNT(*) FILTER (WHERE event_type = 'welcome_shown'),
        COUNT(*) FILTER (WHERE event_type = 'welcome_dismissed')
    INTO
        v_page_views,
        v_sessions,
        v_unique_visitors,
        v_returning_visitors,
        v_welcome_shown,
        v_welcome_dismissed
    FROM public.growth_events
    WHERE created_at >= v_start AND created_at < v_end;

    -- 2. Traffic (previous period)
    SELECT
        COUNT(*) FILTER (WHERE event_type = 'page_view'),
        COUNT(DISTINCT session_id) FILTER (WHERE event_type IN ('visit_start', 'page_view')),
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type IN ('visit_start', 'page_view')),
        COUNT(DISTINCT visitor_id) FILTER (WHERE event_type IN ('visit_start', 'page_view') AND is_returning_visitor = true)
    INTO
        v_prev_page_views,
        v_prev_sessions,
        v_prev_unique_visitors,
        v_prev_returning_visitors
    FROM public.growth_events
    WHERE created_at >= v_prev_start AND created_at < v_prev_end;

    -- 3. Customers (real database records)
    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE registered_at IS NOT NULL),
        COUNT(*) FILTER (WHERE registered_at IS NULL),
        COUNT(*) FILTER (WHERE registered_at >= v_start AND registered_at < v_end),
        COUNT(*) FILTER (WHERE registered_at >= v_prev_start AND registered_at < v_prev_end)
    INTO
        v_total_customers,
        v_total_registered,
        v_order_only_customers,
        v_new_registered,
        v_prev_new_registered
    FROM public.customers
    WHERE deleted_at IS NULL;

    -- Ordering customers (excluding cancelled orders)
    SELECT COUNT(DISTINCT customer_id)
    INTO v_customers_with_orders
    FROM public.orders
    WHERE status <> 'cancelled';

    SELECT COUNT(DISTINCT c.id)
    INTO v_registered_with_orders
    FROM public.customers c
    JOIN public.orders o ON o.customer_id = c.id AND o.status <> 'cancelled'
    WHERE c.deleted_at IS NULL AND c.registered_at IS NOT NULL;

    v_registered_without_orders := GREATEST(0, v_total_registered - v_registered_with_orders);

    -- Returning customers: customers with >= 2 non-cancelled orders OR registered customers who revisited
    SELECT COUNT(*)
    INTO v_returning_customers
    FROM (
        SELECT customer_id
        FROM public.orders
        WHERE status <> 'cancelled'
        GROUP BY customer_id
        HAVING COUNT(*) >= 2
        UNION
        SELECT DISTINCT customer_id
        FROM public.growth_events
        WHERE customer_id IS NOT NULL
          AND is_returning_visitor = true
          AND created_at >= v_start AND created_at < v_end
    ) rc;

    -- Push enabled customers & active subscriptions
    SELECT
        COUNT(DISTINCT ps.customer_id),
        COUNT(*)
    INTO v_push_enabled_customers, v_active_push_subs
    FROM public.push_subscriptions ps
    JOIN public.customers c ON c.id = ps.customer_id AND c.deleted_at IS NULL
    WHERE ps.status = 'active';

    SELECT COUNT(*)
    INTO v_registered_without_push
    FROM public.customers c
    WHERE c.deleted_at IS NULL
      AND c.registered_at IS NOT NULL
      AND NOT EXISTS (
          SELECT 1 FROM public.push_subscriptions ps
          WHERE ps.customer_id = c.id AND ps.status = 'active'
      );

    -- Consistent conversion rate (visitors in period who registered in period / unique visitors in period)
    SELECT COUNT(DISTINCT ge.visitor_id)
    INTO v_registered_visitors_in_period
    FROM public.growth_events ge
    WHERE ge.event_type = 'registration_completed'
      AND ge.created_at >= v_start AND ge.created_at < v_end
      AND EXISTS (
          SELECT 1 FROM public.growth_events v
          WHERE v.visitor_id = ge.visitor_id
            AND v.event_type IN ('visit_start', 'page_view')
            AND v.created_at >= v_start AND v.created_at < v_end
      );

    SELECT COUNT(DISTINCT ge.visitor_id)
    INTO v_prev_registered_visitors
    FROM public.growth_events ge
    WHERE ge.event_type = 'registration_completed'
      AND ge.created_at >= v_prev_start AND ge.created_at < v_prev_end
      AND EXISTS (
          SELECT 1 FROM public.growth_events v
          WHERE v.visitor_id = ge.visitor_id
            AND v.event_type IN ('visit_start', 'page_view')
            AND v.created_at >= v_prev_start AND v.created_at < v_prev_end
      );

    IF v_unique_visitors > 0 THEN
        v_conversion_rate := LEAST(
            100.0,
            ROUND((v_registered_visitors_in_period::numeric / v_unique_visitors::numeric) * 100.0, 1)
        );
    END IF;

    IF v_prev_unique_visitors > 0 THEN
        v_prev_conversion_rate := LEAST(
            100.0,
            ROUND((v_prev_registered_visitors::numeric / v_prev_unique_visitors::numeric) * 100.0, 1)
        );
    END IF;

    -- 4. Orders & Revenue (strictly non-cancelled real orders)
    SELECT
        COUNT(*) FILTER (WHERE created_at >= v_start AND created_at < v_end),
        COALESCE(SUM(COALESCE(total, subtotal)) FILTER (WHERE created_at >= v_start AND created_at < v_end), 0),
        COUNT(*) FILTER (WHERE created_at >= v_prev_start AND created_at < v_prev_end),
        COALESCE(SUM(COALESCE(total, subtotal)) FILTER (WHERE created_at >= v_prev_start AND created_at < v_prev_end), 0),
        COUNT(*),
        COALESCE(SUM(COALESCE(total, subtotal)), 0),
        COUNT(*) FILTER (WHERE attributed_campaign_id IS NOT NULL AND created_at >= v_start AND created_at < v_end),
        COALESCE(SUM(COALESCE(total, subtotal)) FILTER (WHERE attributed_campaign_id IS NOT NULL AND created_at >= v_start AND created_at < v_end), 0)
    INTO
        v_period_orders,
        v_period_revenue,
        v_prev_period_orders,
        v_prev_period_revenue,
        v_all_time_orders,
        v_all_time_revenue,
        v_attr_orders,
        v_attr_revenue
    FROM public.orders
    WHERE status <> 'cancelled';

    -- 5. Coupons
    SELECT
        COUNT(*),
        COUNT(*) FILTER (WHERE status = 'issued' AND expires_at > now()),
        COUNT(*) FILTER (WHERE status = 'reserved'),
        COUNT(*) FILTER (WHERE status = 'redeemed'),
        COUNT(*) FILTER (WHERE status = 'expired' OR (status = 'issued' AND expires_at <= now())),
        COUNT(*) FILTER (WHERE status = 'revoked')
    INTO
        v_coupons_issued,
        v_coupons_active,
        v_coupons_reserved,
        v_coupons_redeemed,
        v_coupons_expired,
        v_coupons_revoked
    FROM public.coupons;

    -- 6. Marketing & Campaign Performance (in period)
    SELECT COUNT(*)
    INTO v_campaigns_sent
    FROM public.campaigns
    WHERE status IN ('completed', 'partially_failed', 'failed')
      AND COALESCE(started_at, created_at) >= v_start
      AND COALESCE(started_at, created_at) < v_end;

    SELECT
        COUNT(*) FILTER (WHERE status = 'queued'),
        COUNT(*) FILTER (WHERE attempted_at IS NOT NULL),
        COUNT(*) FILTER (WHERE accepted_at IS NOT NULL),
        COUNT(*) FILTER (WHERE status = 'failed'),
        COUNT(*) FILTER (WHERE clicked_at IS NOT NULL),
        COUNT(*) FILTER (WHERE closed_at IS NOT NULL)
    INTO
        v_del_queued,
        v_del_attempted,
        v_del_accepted,
        v_del_failed,
        v_del_clicked,
        v_del_closed
    FROM public.notification_deliveries
    WHERE created_at >= v_start AND created_at < v_end;

    IF v_del_accepted > 0 THEN
        v_click_rate := LEAST(
            100.0,
            ROUND((v_del_clicked::numeric / v_del_accepted::numeric) * 100.0, 1)
        );
    END IF;

    -- 7. Daily timeseries in Africa/Cairo timezone
    WITH days AS (
        SELECT generate_series(
            (v_start AT TIME ZONE 'Africa/Cairo')::date,
            ((v_end - interval '1 second') AT TIME ZONE 'Africa/Cairo')::date,
            interval '1 day'
        )::date AS d
    ),
    ev AS (
        SELECT
            (created_at AT TIME ZONE 'Africa/Cairo')::date AS d,
            COUNT(*) FILTER (WHERE event_type = 'page_view') AS page_views,
            COUNT(DISTINCT session_id) FILTER (WHERE event_type IN ('visit_start', 'page_view')) AS sessions,
            COUNT(DISTINCT visitor_id) FILTER (WHERE event_type IN ('visit_start', 'page_view')) AS visitors,
            COUNT(DISTINCT visitor_id) FILTER (WHERE event_type IN ('visit_start', 'page_view') AND is_returning_visitor = true) AS returning_visitors
        FROM public.growth_events
        WHERE created_at >= v_start AND created_at < v_end
        GROUP BY 1
    ),
    regs AS (
        SELECT
            (registered_at AT TIME ZONE 'Africa/Cairo')::date AS d,
            COUNT(*) AS registrations
        FROM public.customers
        WHERE deleted_at IS NULL
          AND registered_at >= v_start AND registered_at < v_end
        GROUP BY 1
    ),
    ords AS (
        SELECT
            (created_at AT TIME ZONE 'Africa/Cairo')::date AS d,
            COUNT(*) AS orders_count,
            COALESCE(SUM(COALESCE(total, subtotal)), 0) AS revenue
        FROM public.orders
        WHERE status <> 'cancelled'
          AND created_at >= v_start AND created_at < v_end
        GROUP BY 1
    )
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'date', to_char(days.d, 'YYYY-MM-DD'),
                'visitors', COALESCE(ev.visitors, 0),
                'sessions', COALESCE(ev.sessions, 0),
                'pageViews', COALESCE(ev.page_views, 0),
                'returningVisitors', COALESCE(ev.returning_visitors, 0),
                'registrations', COALESCE(regs.registrations, 0),
                'orders', COALESCE(ords.orders_count, 0),
                'revenue', COALESCE(ords.revenue, 0)
            )
            ORDER BY days.d ASC
        ),
        '[]'::jsonb
    )
    INTO v_daily
    FROM days
    LEFT JOIN ev ON ev.d = days.d
    LEFT JOIN regs ON regs.d = days.d
    LEFT JOIN ords ON ords.d = days.d;

    RETURN jsonb_build_object(
        'timezone', 'Africa/Cairo',
        'periodStart', v_start,
        'periodEnd', v_end,
        'traffic', jsonb_build_object(
            'pageViews', v_page_views,
            'sessions', v_sessions,
            'totalVisits', v_sessions,
            'uniqueVisitors', v_unique_visitors,
            'returningVisitors', v_returning_visitors,
            'newVisitors', GREATEST(0, v_unique_visitors - v_returning_visitors),
            'welcomeShown', v_welcome_shown,
            'welcomeDismissed', v_welcome_dismissed,
            'previous', jsonb_build_object(
                'pageViews', v_prev_page_views,
                'sessions', v_prev_sessions,
                'uniqueVisitors', v_prev_unique_visitors,
                'returningVisitors', v_prev_returning_visitors
            )
        ),
        'customers', jsonb_build_object(
            'totalCustomers', v_total_customers,
            'totalRegistered', v_total_registered,
            'orderOnlyCustomers', v_order_only_customers,
            'periodRegistrations', v_new_registered,
            'prevPeriodRegistrations', v_prev_new_registered,
            'uniqueOrderingCustomers', v_customers_with_orders,
            'registeredWithOrders', v_registered_with_orders,
            'registeredWithoutOrders', v_registered_without_orders,
            'returningCustomers', v_returning_customers,
            'pushEnabledCustomers', v_push_enabled_customers,
            'registeredWithoutPush', v_registered_without_push,
            'registeredVisitors', v_registered_visitors_in_period,
            'conversionRate', v_conversion_rate,
            'prevConversionRate', v_prev_conversion_rate
        ),
        'orders', jsonb_build_object(
            'periodOrders', v_period_orders,
            'prevPeriodOrders', v_prev_period_orders,
            'periodRevenue', v_period_revenue,
            'prevPeriodRevenue', v_prev_period_revenue,
            'allTimeOrders', v_all_time_orders,
            'allTimeRevenue', v_all_time_revenue,
            'campaignAttributedOrders', v_attr_orders,
            'campaignAttributedRevenue', v_attr_revenue
        ),
        'coupons', jsonb_build_object(
            'issued', v_coupons_issued,
            'active', v_coupons_active,
            'reserved', v_coupons_reserved,
            'redeemed', v_coupons_redeemed,
            'expired', v_coupons_expired,
            'revoked', v_coupons_revoked
        ),
        'marketing', jsonb_build_object(
            'campaignsSent', v_campaigns_sent,
            'activePushSubscriptions', v_active_push_subs,
            'queued', v_del_queued,
            'attempted', v_del_attempted,
            'accepted', v_del_accepted,
            'failed', v_del_failed,
            'clicked', v_del_clicked,
            'closed', v_del_closed,
            'clickRate', v_click_rate
        ),
        'daily', v_daily
    );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.get_growth_intelligence_v2(TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_growth_intelligence_v2(TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ, TIMESTAMPTZ) TO service_role;
