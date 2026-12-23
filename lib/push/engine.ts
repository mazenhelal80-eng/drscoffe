// ==============================================================================
// DR's Coffee — Web Push Notification Sending Engine (Phase 2 + Phase 3 Ready)
// File: lib/push/engine.ts
// Sends Web Push notifications via VAPID with per-device fault isolation,
// idempotency keys, chunked concurrency, automatic 404/410 expiration, and
// zero credential leakage in responses or logs.
// ==============================================================================

import "server-only";
import * as webpush from "web-push";
import { getAdminClient } from "@/lib/supabase/admin";
import { getVapidConfig } from "@/lib/push/config";
import {
  type ValidatedNotificationPayload,
  createDeliveryTrackToken,
  sanitizeTargetUrl,
} from "@/lib/push/validation";
import {
  type PushErrorCategory,
  classifyWebPushError,
} from "@/lib/push/errors";
import {
  evaluateSegmentAudience,
  sanitizeSegmentLogic,
  sanitizeSegmentRules,
} from "@/lib/campaigns/segments";

const MAX_DEVICES_PER_REQUEST = 50;
const MAX_CAMPAIGN_BATCH_SIZE = 200;
const CHUNK_CONCURRENCY = 10;
const FAILURE_DISABLE_THRESHOLD = 5;

export interface PushSendDeviceResult {
  deliveryId: string;
  subscriptionId: string;
  platform: string | null;
  browser: string | null;
  status: "accepted" | "failed";
  httpStatus: number | null;
  errorCode: PushErrorCategory | null;
  arabicExplanation: string | null;
  retryable: boolean;
  subscriptionDeactivated: boolean;
}

export interface PushSendSummary {
  notificationId: string;
  totalTargets: number;
  acceptedByPushService: number;
  failed: number;
  deactivatedSubscriptions: number;
  devices: PushSendDeviceResult[];
}

interface ActiveSubRow {
  id: string;
  customer_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  platform: string | null;
  browser: string | null;
  failure_count: number;
}

/**
 * Sends a notification to all active push subscriptions of a single customer
 * (multi-device, independent failure handling, idempotent).
 */
export async function sendNotificationToCustomer(params: {
  customerId: string;
  subscriptionId?: string | null;
  payload: ValidatedNotificationPayload;
  createdByUserId: string | null;
  idempotencyKey?: string | null;
}): Promise<PushSendSummary> {
  const vapid = getVapidConfig();
  if (!vapid) {
    throw new Error("PUSH_NOT_CONFIGURED");
  }

  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  const adminClient = getAdminClient();

  // 1. Idempotency guard: if this idempotencyKey was already sent, return existing record
  if (params.idempotencyKey) {
    const { data: existing } = await adminClient
      .from("notifications")
      .select("id, total_targets, accepted_count, failed_count")
      .eq("idempotency_key", params.idempotencyKey)
      .maybeSingle();

    if (existing) {
      return {
        notificationId: existing.id,
        totalTargets: existing.total_targets,
        acceptedByPushService: existing.accepted_count,
        failed: existing.failed_count,
        deactivatedSubscriptions: 0,
        devices: [],
      };
    }
  }

  // 2. Load active subscriptions for this customer (optionally scoped to one specific device)
  let subQuery = adminClient
    .from("push_subscriptions")
    .select("id, customer_id, endpoint, p256dh, auth, platform, browser, failure_count")
    .eq("customer_id", params.customerId)
    .eq("status", "active")
    .order("updated_at", { ascending: false })
    .limit(MAX_DEVICES_PER_REQUEST);

  if (params.subscriptionId) {
    subQuery = subQuery.eq("id", params.subscriptionId);
  }

  const { data: subsData, error: subErr } = await subQuery;

  if (subErr) {
    throw new Error("SUBSCRIPTIONS_FETCH_FAILED");
  }

  const subs = (subsData || []) as ActiveSubRow[];
  if (subs.length === 0) {
    throw new Error("NO_ACTIVE_SUBSCRIPTIONS");
  }

  // 3. Create notification record
  const { data: notif, error: notifErr } = await adminClient
    .from("notifications")
    .insert({
      notification_type: params.payload.notificationType,
      title: params.payload.title,
      body: params.payload.body,
      target_url: params.payload.targetUrl,
      icon_url: params.payload.iconUrl,
      badge_url: params.payload.badgeUrl,
      image_url: params.payload.imageUrl,
      created_by_user_id: params.createdByUserId,
      target_customer_id: params.customerId,
      idempotency_key: params.idempotencyKey || null,
      status: "processing",
      total_targets: subs.length,
    })
    .select("id, created_at")
    .single();

  if (notifErr || !notif) {
    throw new Error("NOTIFICATION_CREATE_FAILED");
  }

  // 4. Create queued delivery records (unique per notification + subscription)
  const deliveryInserts = subs.map((s) => ({
    notification_id: notif.id,
    subscription_id: s.id,
    customer_id: s.customer_id,
    status: "queued" as const,
  }));

  const { data: deliveriesData, error: delErr } = await adminClient
    .from("notification_deliveries")
    .upsert(deliveryInserts, {
      onConflict: "notification_id,subscription_id",
      ignoreDuplicates: true,
    })
    .select("id, subscription_id");

  if (delErr || !deliveriesData) {
    throw new Error("DELIVERY_QUEUE_FAILED");
  }

  const deliveryIdBySub = new Map<string, string>();
  for (const d of deliveriesData) {
    deliveryIdBySub.set(d.subscription_id, d.id);
  }

  // 5. Deliver in bounded concurrent chunks; isolate each device failure independently
  const deviceResults: PushSendDeviceResult[] = [];
  let acceptedCount = 0;
  let failedCount = 0;
  let deactivatedCount = 0;

  for (let i = 0; i < subs.length; i += CHUNK_CONCURRENCY) {
    const chunk = subs.slice(i, i + CHUNK_CONCURRENCY);

    const settled = await Promise.allSettled(
      chunk.map(async (sub): Promise<PushSendDeviceResult> => {
        const deliveryId = deliveryIdBySub.get(sub.id) || "";
        const nowIso = new Date().toISOString();
        const trackToken = createDeliveryTrackToken(deliveryId, notif.id);

        // Structured payload — ZERO customer PII inside push payload
        const wirePayload = JSON.stringify({
          notificationId: notif.id,
          notificationType: params.payload.notificationType,
          title: params.payload.title,
          body: params.payload.body,
          icon: params.payload.iconUrl,
          badge: params.payload.badgeUrl,
          image: params.payload.imageUrl,
          targetUrl: params.payload.targetUrl,
          trackToken,
          createdAt: notif.created_at,
        });

        await adminClient
          .from("notification_deliveries")
          .update({ status: "attempted", attempted_at: nowIso, updated_at: nowIso })
          .eq("id", deliveryId);

        // Up to 2 attempts ONLY for retryable 429 / 5xx errors; never blind-retry VAPID/crypto/404/410
        let lastErr: unknown = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            const res = await webpush.sendNotification(
              {
                endpoint: sub.endpoint,
                keys: { p256dh: sub.p256dh, auth: sub.auth },
              },
              wirePayload,
              { TTL: 60 * 60 * 12, urgency: "normal" } // 12h TTL
            );

            const doneIso = new Date().toISOString();
            await Promise.all([
              adminClient
                .from("notification_deliveries")
                .update({
                  status: "accepted",
                  http_status: res.statusCode ?? 201,
                  accepted_at: doneIso,
                  updated_at: doneIso,
                })
                .eq("id", deliveryId),
              adminClient
                .from("push_subscriptions")
                .update({
                  last_success_at: doneIso,
                  failure_count: 0,
                  last_failure_reason: null,
                  updated_at: doneIso,
                })
                .eq("id", sub.id),
            ]);

            return {
              deliveryId,
              subscriptionId: sub.id,
              platform: sub.platform,
              browser: sub.browser,
              status: "accepted",
              httpStatus: res.statusCode ?? 201,
              errorCode: null,
              arabicExplanation: null,
              retryable: false,
              subscriptionDeactivated: false,
            };
          } catch (err: unknown) {
            lastErr = err;
            const classifiedAttempt = classifyWebPushError(err);
            const shouldRetryNow =
              attempt === 0 &&
              (classifiedAttempt.category === "PUSH_SERVICE_RATE_LIMIT" ||
                classifiedAttempt.category === "PUSH_SERVICE_TEMPORARY_ERROR");
            if (!shouldRetryNow) break;
            await new Promise((r) =>
              setTimeout(r, classifiedAttempt.category === "PUSH_SERVICE_RATE_LIMIT" ? 400 : 250)
            );
          }
        }

        const doneIso = new Date().toISOString();
        const classified = classifyWebPushError(lastErr);

        // Never deactivate valid subscriptions on VAPID, payload, rate-limit, or temporary 5xx errors
        const nextFailures =
          classified.category === "VAPID_CONFIGURATION_ERROR" ||
          classified.category === "PAYLOAD_ENCRYPTION_ERROR"
            ? sub.failure_count || 0
            : (sub.failure_count || 0) + 1;

        const shouldDeactivate =
          classified.shouldDeactivateSubscription ||
          (classified.category === "UNKNOWN_PUSH_ERROR" &&
            nextFailures >= FAILURE_DISABLE_THRESHOLD);

        const nextSubStatus = classified.deactivateStatus
          ? classified.deactivateStatus
          : shouldDeactivate
          ? "failed"
          : "active";

        console.warn("[push:send_failed]", {
          notificationId: notif.id,
          deliveryId,
          category: classified.category,
          httpStatus: classified.httpStatus,
          deactivated: shouldDeactivate,
        });

        await Promise.all([
          adminClient
            .from("notification_deliveries")
            .update({
              status: "failed",
              http_status: classified.httpStatus,
              error_code: classified.category,
              error_message: classified.safeMessage,
              updated_at: doneIso,
            })
            .eq("id", deliveryId),
          adminClient
            .from("push_subscriptions")
            .update({
              status: nextSubStatus,
              failure_count: nextFailures,
              last_failure_at: doneIso,
              last_failure_reason: classified.category,
              updated_at: doneIso,
            })
            .eq("id", sub.id),
        ]);

        return {
          deliveryId,
          subscriptionId: sub.id,
          platform: sub.platform,
          browser: sub.browser,
          status: "failed",
          httpStatus: classified.httpStatus,
          errorCode: classified.category,
          arabicExplanation: classified.arabicExplanation,
          retryable: classified.retryable,
          subscriptionDeactivated: shouldDeactivate,
        };
      })
    );

    for (const r of settled) {
      if (r.status === "fulfilled") {
        deviceResults.push(r.value);
        if (r.value.status === "accepted") acceptedCount++;
        else failedCount++;
        if (r.value.subscriptionDeactivated) deactivatedCount++;
      } else {
        failedCount++;
      }
    }
  }

  // 6. Finalize notification summary
  await adminClient
    .from("notifications")
    .update({
      status: acceptedCount > 0 ? "completed" : "failed",
      accepted_count: acceptedCount,
      failed_count: failedCount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", notif.id);

  return {
    notificationId: notif.id,
    totalTargets: subs.length,
    acceptedByPushService: acceptedCount,
    failed: failedCount,
    deactivatedSubscriptions: deactivatedCount,
    devices: deviceResults,
  };
}

export interface CampaignBatchResult {
  campaignId: string;
  notificationId: string | null;
  status: string;
  targetedCustomers: number;
  eligibleSubscriptions: number;
  processedInBatch: number;
  remainingQueued: number;
  acceptedByPushService: number;
  failed: number;
  deactivatedSubscriptions: number;
}

/**
 * Durable, chunked, idempotent campaign delivery processor.
 * - Re-verifies segment audience & active subscription eligibility at send time.
 * - Never sends cancelled or already-completed campaigns.
 * - Caps each HTTP/worker invocation at MAX_CAMPAIGN_BATCH_SIZE devices.
 * - Retries transient 5xx/429 once; auto-expires 404/410 subscriptions.
 */
export async function executeCampaignBatch(params: {
  campaignId: string;
  workerId: string;
  maxDevicesPerBatch?: number;
}): Promise<CampaignBatchResult> {
  const vapid = getVapidConfig();
  if (!vapid) {
    throw new Error("PUSH_NOT_CONFIGURED");
  }

  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  const adminClient = getAdminClient();
  const batchLimit = Math.max(
    1,
    Math.min(params.maxDevicesPerBatch ?? MAX_CAMPAIGN_BATCH_SIZE, MAX_CAMPAIGN_BATCH_SIZE)
  );

  // 1. Load campaign
  const { data: campaign, error: campErr } = await adminClient
    .from("campaigns")
    .select("*")
    .eq("id", params.campaignId)
    .single();

  if (campErr || !campaign) {
    throw new Error("CAMPAIGN_NOT_FOUND");
  }

  // Never send cancelled or already-finished campaigns twice
  if (
    campaign.status === "cancelled" ||
    campaign.status === "completed" ||
    campaign.status === "partially_failed" ||
    campaign.status === "failed"
  ) {
    return {
      campaignId: campaign.id,
      notificationId: campaign.notification_id,
      status: campaign.status,
      targetedCustomers: campaign.targeted_customers_count,
      eligibleSubscriptions: campaign.eligible_subscriptions_count,
      processedInBatch: 0,
      remainingQueued: 0,
      acceptedByPushService: campaign.accepted_count,
      failed: campaign.failed_count,
      deactivatedSubscriptions: 0,
    };
  }

  // 2. Ensure notification record exists & queued deliveries are seeded (idempotent)
  let notificationId = campaign.notification_id;
  let targetedCustomers = campaign.targeted_customers_count;
  let eligibleSubscriptions = campaign.eligible_subscriptions_count;
  let createdAtIso = new Date().toISOString();

  if (!notificationId) {
    // Re-verify audience eligibility at send time (excludes unsubscribed/revoked/deleted)
    const rules = sanitizeSegmentRules(campaign.segment_rules);
    const logic = sanitizeSegmentLogic(campaign.segment_logic);
    const evaluated = await evaluateSegmentAudience({ rules, logic });

    targetedCustomers = evaluated.eligibleCustomerIds.length;
    eligibleSubscriptions = evaluated.eligibleSubscriptionIds.length;

    if (eligibleSubscriptions === 0) {
      const doneIso = new Date().toISOString();
      await adminClient
        .from("campaigns")
        .update({
          status: "completed",
          targeted_customers_count: 0,
          eligible_subscriptions_count: 0,
          accepted_count: 0,
          failed_count: 0,
          completed_at: doneIso,
          worker_lock_id: null,
          worker_locked_at: null,
          updated_at: doneIso,
        })
        .eq("id", campaign.id);

      return {
        campaignId: campaign.id,
        notificationId: null,
        status: "completed",
        targetedCustomers: 0,
        eligibleSubscriptions: 0,
        processedInBatch: 0,
        remainingQueued: 0,
        acceptedByPushService: 0,
        failed: 0,
        deactivatedSubscriptions: 0,
      };
    }

    const safeTarget = sanitizeTargetUrl(campaign.target_url).url;
    const notifIdempotency = campaign.idempotency_key || `campaign:${campaign.id}`;

    const { data: notif, error: notifErr } = await adminClient
      .from("notifications")
      .insert({
        campaign_id: campaign.id,
        notification_type: "campaign",
        title: campaign.title,
        body: campaign.body,
        target_url: safeTarget,
        icon_url: "/icons/icon-192x192.png",
        badge_url: "/icons/icon-192x192.png",
        image_url: campaign.image_url,
        created_by_user_id: campaign.created_by_user_id,
        idempotency_key: notifIdempotency,
        status: "processing",
        total_targets: eligibleSubscriptions,
      })
      .select("id, created_at")
      .single();

    if (notifErr || !notif) {
      throw new Error("CAMPAIGN_NOTIFICATION_CREATE_FAILED");
    }

    notificationId = notif.id;
    createdAtIso = notif.created_at;

    // Fetch exact customer_id for each eligible active subscription
    const { data: activeSubMeta } = await adminClient
      .from("push_subscriptions")
      .select("id, customer_id")
      .in("id", evaluated.eligibleSubscriptionIds)
      .eq("status", "active");

    const deliveryRows = (activeSubMeta || []).map((s) => ({
      notification_id: notificationId!,
      subscription_id: s.id,
      customer_id: s.customer_id,
      status: "queued" as const,
    }));

    // Insert in chunks of 500 with ON CONFLICT DO NOTHING
    for (let i = 0; i < deliveryRows.length; i += 500) {
      await adminClient.from("notification_deliveries").upsert(deliveryRows.slice(i, i + 500), {
        onConflict: "notification_id,subscription_id",
        ignoreDuplicates: true,
      });
    }

    await adminClient
      .from("campaigns")
      .update({
        notification_id: notificationId,
        targeted_customers_count: targetedCustomers,
        eligible_subscriptions_count: deliveryRows.length,
        status: "sending",
        started_at: campaign.started_at || new Date().toISOString(),
        worker_lock_id: params.workerId,
        worker_locked_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", campaign.id);
  }

  // 3. Recover any stale 'attempted' deliveries (>15 min old) left by a crashed worker back to 'queued'
  const staleCutoffIso = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  await adminClient
    .from("notification_deliveries")
    .update({ status: "queued", updated_at: new Date().toISOString() })
    .eq("notification_id", notificationId)
    .eq("status", "attempted")
    .lt("attempted_at", staleCutoffIso);

  // Fetch next bounded batch of queued deliveries
  const { data: queuedDeliveries } = await adminClient
    .from("notification_deliveries")
    .select("id, subscription_id, customer_id")
    .eq("notification_id", notificationId)
    .eq("status", "queued")
    .order("created_at", { ascending: true })
    .limit(batchLimit);

  const batch = queuedDeliveries || [];
  let deactivatedCount = 0;

  if (batch.length > 0) {
    const subIds = batch.map((b) => b.subscription_id);
    const { data: subsData } = await adminClient
      .from("push_subscriptions")
      .select("id, customer_id, endpoint, p256dh, auth, platform, browser, failure_count, status")
      .in("id", subIds);

    const subMap = new Map<string, ActiveSubRow & { status: string }>();
    for (const s of subsData || []) {
      subMap.set(s.id, s as ActiveSubRow & { status: string });
    }

    const safeTarget = sanitizeTargetUrl(campaign.target_url).url;

    for (let i = 0; i < batch.length; i += CHUNK_CONCURRENCY) {
      // Check if campaign was cancelled mid-processing before dispatching next chunk
      const { data: liveCamp } = await adminClient
        .from("campaigns")
        .select("status")
        .eq("id", campaign.id)
        .maybeSingle();

      if (liveCamp?.status === "cancelled") {
        break;
      }

      const chunk = batch.slice(i, i + CHUNK_CONCURRENCY);

      const settled = await Promise.allSettled(
        chunk.map(async (del) => {
          const sub = subMap.get(del.subscription_id);
          const nowIso = new Date().toISOString();

          // Re-verify subscription is still active at exact send moment
          if (!sub || sub.status !== "active") {
            await adminClient
              .from("notification_deliveries")
              .update({
                status: "failed",
                error_code: "SUBSCRIPTION_INACTIVE",
                error_message: "Subscription was revoked or deactivated before delivery",
                attempted_at: nowIso,
                updated_at: nowIso,
              })
              .eq("id", del.id);
            return { status: "failed" as const, deactivated: false };
          }

          await adminClient
            .from("notification_deliveries")
            .update({ status: "attempted", attempted_at: nowIso, updated_at: nowIso })
            .eq("id", del.id);

          const trackToken = createDeliveryTrackToken(del.id, notificationId!);
          const wirePayload = JSON.stringify({
            notificationId,
            campaignId: campaign.id,
            notificationType: "campaign",
            title: campaign.title,
            body: campaign.body,
            icon: "/icons/icon-192x192.png",
            badge: "/icons/icon-192x192.png",
            image: campaign.image_url,
            targetUrl: safeTarget,
            trackToken,
            createdAt: createdAtIso,
          });

          // Up to 2 attempts for transient 5xx / 429 errors; never retry 404/410
          let lastErr: unknown = null;
          for (let attempt = 0; attempt < 2; attempt++) {
            try {
              const res = await webpush.sendNotification(
                {
                  endpoint: sub.endpoint,
                  keys: { p256dh: sub.p256dh, auth: sub.auth },
                },
                wirePayload,
                { TTL: 60 * 60 * 12 }
              );

              const doneIso = new Date().toISOString();
              await Promise.all([
                adminClient
                  .from("notification_deliveries")
                  .update({
                    status: "accepted",
                    http_status: res.statusCode ?? 201,
                    accepted_at: doneIso,
                    updated_at: doneIso,
                  })
                  .eq("id", del.id),
                adminClient
                  .from("push_subscriptions")
                  .update({
                    last_success_at: doneIso,
                    failure_count: 0,
                    last_failure_reason: null,
                    updated_at: doneIso,
                  })
                  .eq("id", sub.id),
              ]);

              return { status: "accepted" as const, deactivated: false };
            } catch (err: unknown) {
              lastErr = err;
              const classifiedAttempt = classifyWebPushError(err);
              const isTransient =
                classifiedAttempt.category === "PUSH_SERVICE_RATE_LIMIT" ||
                classifiedAttempt.category === "PUSH_SERVICE_TEMPORARY_ERROR";
              if (!isTransient || attempt === 1) break;
              await new Promise((r) =>
                setTimeout(r, classifiedAttempt.category === "PUSH_SERVICE_RATE_LIMIT" ? 400 : 250)
              );
            }
          }

          const doneIso = new Date().toISOString();
          const classified = classifyWebPushError(lastErr);

          const nextFailures =
            classified.category === "VAPID_CONFIGURATION_ERROR" ||
            classified.category === "PAYLOAD_ENCRYPTION_ERROR"
              ? sub.failure_count || 0
              : (sub.failure_count || 0) + 1;

          const shouldDeactivate =
            classified.shouldDeactivateSubscription ||
            (classified.category === "UNKNOWN_PUSH_ERROR" &&
              nextFailures >= FAILURE_DISABLE_THRESHOLD);

          const nextSubStatus = classified.deactivateStatus
            ? classified.deactivateStatus
            : shouldDeactivate
            ? "failed"
            : "active";

          console.warn("[push:campaign_delivery_failed]", {
            campaignId: campaign.id,
            notificationId,
            deliveryId: del.id,
            category: classified.category,
            httpStatus: classified.httpStatus,
            deactivated: shouldDeactivate,
          });

          await Promise.all([
            adminClient
              .from("notification_deliveries")
              .update({
                status: "failed",
                http_status: classified.httpStatus,
                error_code: classified.category,
                error_message: classified.safeMessage,
                updated_at: doneIso,
              })
              .eq("id", del.id),
            adminClient
              .from("push_subscriptions")
              .update({
                status: nextSubStatus,
                failure_count: nextFailures,
                last_failure_at: doneIso,
                last_failure_reason: classified.category,
                updated_at: doneIso,
              })
              .eq("id", sub.id),
          ]);

          return { status: "failed" as const, deactivated: shouldDeactivate };
        })
      );

      for (const r of settled) {
        if (r.status === "fulfilled" && r.value.deactivated) {
          deactivatedCount++;
        }
      }
    }
  }

  // 4. Recount totals from notification_deliveries for exact consistency
  const { data: allDels } = await adminClient
    .from("notification_deliveries")
    .select("status, accepted_at, clicked_at")
    .eq("notification_id", notificationId);

  let remainingQueued = 0;
  let totalAccepted = 0;
  let totalFailed = 0;
  let totalClicked = 0;

  for (const d of allDels || []) {
    if (d.status === "queued" || d.status === "attempted") remainingQueued++;
    if (d.accepted_at) totalAccepted++;
    if (d.status === "failed") totalFailed++;
    if (d.clicked_at) totalClicked++;
  }

  // If campaign was cancelled mid-processing, preserve 'cancelled' and do not overwrite status
  const { data: finalCampCheck } = await adminClient
    .from("campaigns")
    .select("status")
    .eq("id", campaign.id)
    .maybeSingle();

  const wasCancelled = finalCampCheck?.status === "cancelled";

  const finalStatus = wasCancelled
    ? "cancelled"
    : remainingQueued > 0
    ? "queued"
    : totalAccepted > 0 && totalFailed === 0
    ? "completed"
    : totalAccepted > 0 && totalFailed > 0
    ? "partially_failed"
    : "failed";

  const doneIso = new Date().toISOString();

  await Promise.all([
    adminClient
      .from("notifications")
      .update({
        status: remainingQueued > 0 ? "processing" : totalAccepted > 0 ? "completed" : "failed",
        accepted_count: totalAccepted,
        failed_count: totalFailed,
        updated_at: doneIso,
      })
      .eq("id", notificationId),
    adminClient
      .from("campaigns")
      .update({
        status: finalStatus,
        accepted_count: totalAccepted,
        failed_count: totalFailed,
        clicked_count: totalClicked,
        completed_at: remainingQueued === 0 ? doneIso : null,
        worker_lock_id: null,
        worker_locked_at: null,
        updated_at: doneIso,
      })
      .eq("id", campaign.id),
  ]);

  return {
    campaignId: campaign.id,
    notificationId,
    status: finalStatus,
    targetedCustomers,
    eligibleSubscriptions,
    processedInBatch: batch.length,
    remainingQueued,
    acceptedByPushService: totalAccepted,
    failed: totalFailed,
    deactivatedSubscriptions: deactivatedCount,
  };
}
