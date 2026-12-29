"use client";

import { useEffect, useState } from "react";
import { useLogs } from "@/components/LogsProvider";
import { disablePush, enablePush, getPushState, type PushState } from "@/lib/push";
import { createClient } from "@/lib/supabase/client";

const HELP: Record<PushState, string> = {
  on: "この端末に、毎週金曜の夕方におすすめが届きます。",
  off: "おすすめができたら、この端末にお知らせします。",
  denied: "通知がブロックされています。端末の設定で、このアプリの通知を許可してください。",
  unsupported: "このブラウザでは通知を使えません。iPhoneでは、ホーム画面に追加してから開くと使えます。",
  unconfigured: "通知用の鍵(VAPID)が設定されていないため、通知は使えません。",
};

export default function SettingsPage() {
  const { logs } = useLogs();
  const [push, setPush] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    void getPushState().then(setPush);
  }, []);

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      if (push === "on") {
        await disablePush();
        setPush("off");
      } else {
        setPush(await enablePush());
      }
    } catch (e) {
      console.error(e);
      setError("通知の設定を変更できませんでした。もう一度試してください。");
    } finally {
      setBusy(false);
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(logs, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sake-records.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function logout() {
    setBusy(true);
    await disablePush().catch(console.error);
    await createClient().auth.signOut({ scope: "local" });
    // Cookieの変更をサーバー側へ確実に反映し、前の利用者のデータも残さないよう再読み込みする
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/login");
  }

  return (
    <div className="grid gap-8">
      <h1 className="font-label text-2xl">設定</h1>
      <section className="grid justify-items-start gap-3">
        <h2 className="font-bold">おすすめの通知</h2>
        <p className="text-sm text-muted">{push && HELP[push]}</p>
        {(push === "on" || push === "off") && (
          <button type="button" className="btn" onClick={toggle} disabled={busy}>
            {push === "on" ? "通知を止める" : "通知を受け取る"}
          </button>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </section>
      <section className="grid justify-items-start gap-3">
        <h2 className="font-bold">データの書き出し</h2>
        <p className="text-sm text-muted">{logs.length}件の記録をJSONファイルで保存します。写真は含みません。</p>
        <button type="button" className="btn" onClick={download} disabled={!logs.length}>
          記録を書き出す
        </button>
      </section>
      <section className="grid justify-items-start gap-3">
        <h2 className="font-bold">アカウント</h2>
        <button type="button" className="btn" onClick={logout} disabled={busy}>
          ログアウト
        </button>
      </section>
    </div>
  );
}
