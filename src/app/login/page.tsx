"use client";

import { useState } from "react";
import { Janome } from "@/components/Janome";
import { createClient } from "@/lib/supabase/client";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "メールアドレスかパスワードが違います。",
  email_not_confirmed: "確認メールのリンクを開いてから、ログインしてください。",
  weak_password: "パスワードが短すぎるか、推測されやすいものです。別のものにしてください。",
  signup_disabled: "新規登録は受け付けていません。",
  over_email_send_rate_limit: "メールの送信回数が上限に達しました。しばらく待ってから試してください。",
};

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const credentials = { email: String(form.get("email")), password: String(form.get("password")) };
    setBusy(true);
    setMessage("");
    const { auth } = createClient();
    const { data, error } =
      mode === "login"
        ? await auth.signInWithPassword(credentials)
        : await auth.signUp({ ...credentials, options: { emailRedirectTo: `${location.origin}/login` } });
    if (data.session) {
      // Cookieの変更をサーバー側へ確実に反映し、前の利用者のデータも残さないよう再読み込みする
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
      return;
    }
    setBusy(false);
    if (error) {
      setMessage(MESSAGES[error.code ?? ""] ?? "うまくいきませんでした。通信状態を確認して、もう一度試してください。");
    } else {
      setMode("login");
      setMessage("確認メールを送りました。メールのリンクを開いてから、ここでログインしてください。");
    }
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-8 px-6 py-10">
      <div className="text-center">
        <Janome className="mx-auto size-24 text-ai" />
        <h1 className="mt-5 font-label text-3xl">ききちょこ</h1>
        <p className="mt-2 text-sm text-muted">飲んだお酒を、写真で残す。</p>
      </div>
      <form method="post" onSubmit={submit} className="grid gap-4">
        <label className="grid gap-1.5">
          <span className="text-sm text-muted">メールアドレス</span>
          <input className="field" type="email" name="email" autoComplete="email" required />
        </label>
        <label className="grid gap-1.5">
          <span className="text-sm text-muted">パスワード</span>
          <input
            className="field"
            type="password"
            name="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={mode === "login" ? undefined : 8}
            required
          />
        </label>
        {message && (
          <p role="alert" className="text-sm">
            {message}
          </p>
        )}
        <button type="submit" className="btn btn-main min-h-13 text-base" disabled={busy}>
          {mode === "login" ? "ログイン" : "登録する"}
        </button>
      </form>
      <button
        type="button"
        className="min-h-11 text-sm text-muted underline"
        onClick={() => {
          setMode(mode === "login" ? "signup" : "login");
          setMessage("");
        }}
      >
        {mode === "login" ? "はじめて使う(新規登録)" : "登録済みの方はログイン"}
      </button>
    </main>
  );
}
