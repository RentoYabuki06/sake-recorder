import { geminiErrorResponse } from "@/lib/gemini";
import { createRecommendation, MIN_LOGS } from "@/lib/recommend";
import { createAdminClient, requireAllowedUser } from "@/lib/supabase/server";

export const maxDuration = 60;

export async function POST() {
  const auth = await requireAllowedUser();
  if (auth.error) return auth.error;
  try {
    const recommendation = await createRecommendation(createAdminClient(), auth.userId);
    if (!recommendation) {
      return Response.json({ error: `記録が${MIN_LOGS}件になるとおすすめを作れます。` }, { status: 400 });
    }
    return Response.json({ recommendation });
  } catch (e) {
    return geminiErrorResponse(e);
  }
}
