"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DrinkForm } from "@/components/DrinkForm";
import { Janome } from "@/components/Janome";
import { useLogs } from "@/components/LogsProvider";
import { formatDate, normalizeName, toDateKey } from "@/lib/logs";
import { preparePhoto, readPhotoMeta, type PhotoMeta, type PreparedPhoto } from "@/lib/photo";
import type { Candidate, DrinkInput } from "@/lib/types";

type Step =
  | { name: "pick"; error?: string }
  | { name: "identifying" }
  | { name: "form"; candidates: Candidate[]; chosen: number; notice?: string };

const NO_META: PhotoMeta = { date: null, lat: null, lng: null };

function toInput(candidate: Candidate | undefined, meta: PhotoMeta): DrinkInput {
  return {
    name: candidate?.name ?? "",
    category: candidate?.category ?? "sake",
    subtype: candidate?.subtype ?? null,
    producer: candidate?.producer ?? null,
    region: candidate?.region ?? null,
    country: candidate?.country ?? null,
    vintage: candidate?.vintage ?? null,
    abv: candidate?.abv ?? null,
    description: candidate?.description ?? null,
    origin_lat: candidate?.origin_lat ?? null,
    origin_lng: candidate?.origin_lng ?? null,
    rating: null,
    comment: null,
    drank_on: meta.date ?? toDateKey(new Date()),
    place_name: null,
    place_lat: meta.lat,
    place_lng: meta.lng,
    photo_path: null,
  };
}

async function identify(photo: Blob, signal: AbortSignal): Promise<Candidate[]> {
  let res: Response;
  try {
    res = await fetch("/api/identify", { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: photo, signal });
  } catch {
    throw new Error("通信できませんでした。電波の良い場所で試すか、手で入力してください。");
  }
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.error ?? "銘柄を読み取れませんでした。手で入力してください。");
  return body.candidates;
}

function PhotoButton({ label, capture, main, onPick }: {
  label: string;
  capture?: boolean;
  main?: boolean;
  onPick: (file: File) => void;
}) {
  return (
    <label className={`btn min-h-13 cursor-pointer text-base has-focus-visible:outline-2 ${main ? "btn-main" : ""}`}>
      {label}
      <input
        type="file"
        accept="image/*"
        capture={capture ? "environment" : undefined}
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) onPick(file);
        }}
      />
    </label>
  );
}

export default function NewPage() {
  const router = useRouter();
  const { logs, create } = useLogs();
  const [step, setStep] = useState<Step>({ name: "pick" });
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [meta, setMeta] = useState<PhotoMeta>(NO_META);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function recognize(prepared: PreparedPhoto) {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setStep({ name: "identifying" });
    try {
      const candidates = await identify(prepared.full, controller.signal);
      if (controller.signal.aborted) return;
      setStep({
        name: "form",
        candidates,
        chosen: 0,
        notice: candidates.length ? undefined : "写真からお酒を見つけられませんでした。撮り直すか、手で入力してください。",
      });
    } catch (e) {
      if (controller.signal.aborted) return;
      setStep({ name: "form", candidates: [], chosen: 0, notice: (e as Error).message });
    }
  }

  async function pick(file: File) {
    setStep({ name: "identifying" });
    let prepared: PreparedPhoto;
    try {
      const [p, m] = await Promise.all([preparePhoto(file), readPhotoMeta(file)]);
      prepared = p;
      setMeta(m);
    } catch {
      setStep({ name: "pick", error: "この写真は開けませんでした。別の写真を選んでください。" });
      return;
    }
    setPhoto(prepared);
    setPreview(URL.createObjectURL(prepared.full));
    await recognize(prepared);
  }

  function manual() {
    abort.current?.abort();
    setStep({ name: "form", candidates: [], chosen: 0 });
  }

  if (step.name === "pick") {
    return (
      <div className="mx-auto grid max-w-sm gap-3 pt-8 text-center">
        <Janome className="mx-auto mb-2 size-28 text-ai" />
        <h1 className="font-label text-2xl">ラベルを撮ってください</h1>
        <p className="mb-4 text-sm text-muted">文字が正面からはっきり写ると、正しく読み取れます。</p>
        {step.error && (
          <p role="alert" className="text-sm text-danger">
            {step.error}
          </p>
        )}
        <PhotoButton label="カメラで撮る" capture main onPick={pick} />
        <PhotoButton label="写真から選ぶ" onPick={pick} />
        <button type="button" className="min-h-11 text-sm text-muted underline" onClick={manual}>
          写真なしで記録する
        </button>
      </div>
    );
  }

  if (step.name === "identifying") {
    return (
      <div className="mx-auto grid max-w-sm justify-items-center gap-4">
        <div className="relative w-full overflow-hidden rounded-xl bg-surface">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- 端末内のプレビュー
            <img src={preview} alt="撮った写真" className="max-h-[56dvh] w-full object-contain" />
          ) : (
            <div className="h-64" />
          )}
          <div className="absolute inset-0 grid place-items-center bg-black/35">
            <Janome scanning className="size-24 text-white" />
          </div>
        </div>
        <p role="status" className="font-label text-lg">
          銘柄を読み取っています…
        </p>
        <button type="button" className="min-h-11 text-sm text-muted underline" onClick={manual}>
          待たずに手で入力する
        </button>
      </div>
    );
  }

  const candidate = step.candidates[step.chosen];
  const before = candidate && logs.find((l) => normalizeName(l.name) === normalizeName(candidate.name));

  return (
    <div className="grid gap-6">
      {preview && (
        <div className="flex items-start gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- 端末内のプレビュー */}
          <img src={preview} alt="撮った写真" className="aspect-[4/5] w-28 shrink-0 rounded-xl object-cover" />
          <div className="grid justify-items-start gap-2">
            {candidate && (
              <>
                <p className="font-label text-2xl leading-snug">{candidate.name}</p>
                <p className="text-sm text-muted">
                  {[candidate.producer, candidate.region ?? candidate.country].filter(Boolean).join(" / ")}
                </p>
                {candidate.confidence < 0.6 && (
                  <p className="text-sm">読み取りに自信がありません。銘柄を確認してください。</p>
                )}
                {before && (
                  <p className="text-sm text-ai">
                    {formatDate(before.drank_on)}にも飲んでいます{before.rating ? `(★${before.rating})` : ""}
                  </p>
                )}
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {step.notice && photo && (
                <button type="button" className="btn" onClick={() => void recognize(photo)}>
                  もう一度読み取る
                </button>
              )}
              <PhotoButton label="撮り直す" onPick={pick} />
            </div>
          </div>
        </div>
      )}
      {step.notice && (
        <p role="alert" className="text-sm text-danger">
          {step.notice}
        </p>
      )}
      {step.candidates.length > 1 && (
        <div role="group" aria-label="銘柄の候補" className="grid gap-2">
          <p className="text-sm text-muted">違うときは、ほかの候補から選べます。</p>
          {step.candidates.map((c, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={i === step.chosen}
              onClick={() => setStep({ ...step, chosen: i })}
              className={`min-h-11 rounded-lg border bg-surface px-3 py-2 text-left text-sm ${
                i === step.chosen ? "border-ai font-bold" : "border-line"
              }`}
            >
              {c.name}
              {c.producer && <span className="font-normal text-muted"> {c.producer}</span>}
            </button>
          ))}
        </div>
      )}
      <DrinkForm
        initial={toInput(candidate, meta)}
        candidate={candidate}
        submitLabel="記録する"
        onSubmit={async (input) => {
          await create(input, photo);
          router.push("/");
        }}
      />
    </div>
  );
}
