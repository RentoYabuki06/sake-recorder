import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { recommendDrinks } from "./gemini";
import type { DrinkLog, Recommendation, RecommendationItem } from "./types";

export const MIN_LOGS = 3;

/** おすすめを作って保存する。記録が足りなければ null */
export async function createRecommendation(admin: SupabaseClient, userId: string): Promise<Recommendation | null> {
  const [logs, previous] = await Promise.all([
    admin.from("sake_logs").select("*").eq("user_id", userId).order("drank_on", { ascending: false }).limit(500),
    admin
      .from("sake_recommendations")
      .select("items")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);
  if (logs.error) throw logs.error;
  if (previous.error) throw previous.error;
  if (logs.data.length < MIN_LOGS) return null;

  const names = previous.data.flatMap((r) => (r.items as RecommendationItem[]).map((i) => i.name));
  const result = await recommendDrinks(logs.data as DrinkLog[], names);
  if (!result.items.length) throw new Error("おすすめが0件でした");

  const saved = await admin
    .from("sake_recommendations")
    .insert({ user_id: userId, ...result })
    .select("id, summary, items, created_at")
    .single();
  if (saved.error) throw saved.error;
  return saved.data as Recommendation;
}
