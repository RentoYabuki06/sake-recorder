import { geminiErrorResponse, identifyDrink } from "@/lib/gemini";
import { requireAllowedUser } from "@/lib/supabase/server";

export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  const auth = await requireAllowedUser();
  if (auth.error) return auth.error;

  const image = Buffer.from(await request.arrayBuffer());
  // 端末側でJPEGに縮小してから送られてくる
  if (image.length > MAX_BYTES || image[0] !== 0xff || image[1] !== 0xd8) {
    return Response.json({ error: "この写真は読み込めませんでした。別の写真で試してください。" }, { status: 400 });
  }
  try {
    return Response.json({ candidates: await identifyDrink(image.toString("base64")) });
  } catch (e) {
    return geminiErrorResponse(e);
  }
}
