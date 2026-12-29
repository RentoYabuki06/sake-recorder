import { timingSafeEqual } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendNotification, WebPushError } from "web-push";
import { isAllowedEmail } from "@/lib/env";
import { createRecommendation } from "@/lib/recommend";
import { createAdminClient } from "@/lib/supabase/server";
import type { Recommendation } from "@/lib/types";

export const maxDuration = 300;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function notify(admin: SupabaseClient, userId: string, rec: Recommendation) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!publicKey || !privateKey || !subject) return;

  const { data, error } = await admin.from("sake_push_subscriptions").select("*").eq("user_id", userId);
  if (error) throw error;

  const payload = JSON.stringify({
    title: "今週のおすすめが届きました",
    body: rec.items.map((i) => i.name).join("、"),
    url: "/recommend",
  });
  for (const s of data) {
    try {
      await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
        vapidDetails: { subject, publicKey, privateKey },
      });
    } catch (e) {
      // 404/410 は通知が解除された端末なので登録を消す
      if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) {
        await admin.from("sake_push_subscriptions").delete().eq("user_id", userId).eq("endpoint", s.endpoint);
      } else {
        console.error("push failed", e);
      }
    }
  }
}

/** Vercel Cron から毎週金曜17時(日本時間)に呼ばれる */
export async function GET(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;

  const result = { created: 0, skipped: 0, failed: 0 };
  const dayAgo = new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(); // 二重起動よけ

  for (const user of data.users.filter((u) => isAllowedEmail(u.email))) {
    try {
      const recent = await admin
        .from("sake_recommendations")
        .select("id")
        .eq("user_id", user.id)
        .gte("created_at", dayAgo)
        .limit(1);
      if (recent.error) throw recent.error;
      const rec = recent.data.length ? null : await createRecommendation(admin, user.id);
      if (!rec) {
        result.skipped++;
        continue;
      }
      result.created++;
      await notify(admin, user.id, rec);
    } catch (e) {
      console.error("weekly recommendation failed", user.id, e);
      result.failed++;
    }
  }
  return Response.json(result, { status: result.failed ? 500 : 200 });
}
