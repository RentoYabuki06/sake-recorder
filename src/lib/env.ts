// NEXT_PUBLIC_* はビルド時に文字列へ置き換わるため、必ず名前を直接書く
function required(value: string | undefined, name: string): string {
  if (!value) throw new Error(`環境変数 ${name} が設定されていません (.env.example を参照)`);
  return value;
}

export const supabaseUrl = () =>
  required(process.env.NEXT_PUBLIC_SUPABASE_URL, "NEXT_PUBLIC_SUPABASE_URL");
export const supabasePublishableKey = () =>
  required(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
export const supabaseSecretKey = () => required(process.env.SUPABASE_SECRET_KEY, "SUPABASE_SECRET_KEY");
export const geminiApiKey = () => required(process.env.GEMINI_API_KEY, "GEMINI_API_KEY");

/** AI機能(=Geminiの課金)を使ってよいメールアドレスか。未設定なら全員不可 */
export function isAllowedEmail(email: string | undefined): boolean {
  const allowed = (process.env.ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return !!email && allowed.includes(email.toLowerCase());
}
