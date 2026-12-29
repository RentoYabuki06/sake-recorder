import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { isAllowedEmail, supabasePublishableKey, supabaseSecretKey, supabaseUrl } from "@/lib/env";

export async function createClient() {
  const store = await cookies();
  return createServerClient(supabaseUrl(), supabasePublishableKey(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Component からは書けない。更新は proxy.ts が行う
        }
      },
    },
  });
}

/** RLSを通らない管理者クライアント。サーバー内の限られた処理だけで使う */
export function createAdminClient() {
  return createSupabaseClient(supabaseUrl(), supabaseSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** API用: ログイン済みで、かつAI機能を許可された利用者だけを通す */
export async function requireAllowedUser(): Promise<
  { userId: string; error?: undefined } | { userId?: undefined; error: Response }
> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    return { error: Response.json({ error: "ログインし直してください。" }, { status: 401 }) };
  }
  if (!isAllowedEmail(data.claims.email)) {
    return {
      error: Response.json(
        { error: "このアカウントではAI機能を使えません。ALLOWED_EMAILS の設定を確認してください。" },
        { status: 403 },
      ),
    };
  }
  return { userId: data.claims.sub };
}
