"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Category } from "@/lib/categories";
import type { Sort } from "@/lib/logs";
import type { PreparedPhoto } from "@/lib/photo";
import { createClient } from "@/lib/supabase/client";
import type { DrinkInput, DrinkLog } from "@/lib/types";

const PAGE = 1000; // Supabaseが1回に返す上限
const URL_TTL = 12 * 60 * 60;
const STALE_MS = 30 * 60 * 1000;

export type View = "cards" | "calendar" | "map";
type Filters = { view: View; category: Category | "all"; sort: Sort; query: string };

type LogsContext = {
  logs: DrinkLog[];
  status: "loading" | "ready" | "error";
  reload: () => Promise<void>;
  photoUrl: (path: string | null, size?: "full" | "thumb") => string | undefined;
  create: (input: DrinkInput, photo: PreparedPhoto | null) => Promise<void>;
  update: (log: DrinkLog, input: DrinkInput, photo: PreparedPhoto | null) => Promise<void>;
  remove: (log: DrinkLog) => Promise<void>;
  filters: Filters;
  setFilters: (patch: Partial<Filters>) => void;
};

const Context = createContext<LogsContext | null>(null);

export function useLogs() {
  const value = useContext(Context);
  if (!value) throw new Error("useLogs must be used inside LogsProvider");
  return value;
}

const thumbPath = (path: string) => path.replace(/\.jpg$/, "_s.jpg");

export function LogsProvider({ children }: { children: React.ReactNode }) {
  const [supabase] = useState(createClient);
  const [logs, setLogs] = useState<DrinkLog[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<LogsContext["status"]>("loading");
  const [filters, patchFilters] = useState<Filters>({ view: "cards", category: "all", sort: "newest", query: "" });
  const loadedAt = useRef(0);

  const signPhotos = useCallback(
    async (paths: string[]) => {
      const signed: Record<string, string> = {};
      const all = paths.flatMap((p) => [p, thumbPath(p)]);
      for (let i = 0; i < all.length; i += 500) {
        const { data } = await supabase.storage.from("sake-labels").createSignedUrls(all.slice(i, i + 500), URL_TTL);
        data?.forEach((d) => {
          if (d.path && d.signedUrl) signed[d.path] = d.signedUrl;
        });
      }
      setUrls((prev) => ({ ...prev, ...signed }));
    },
    [supabase],
  );

  const reload = useCallback(async () => {
    const rows: DrinkLog[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("sake_logs")
        .select("*")
        .order("drank_on", { ascending: false })
        .order("id")
        .range(rows.length, rows.length + PAGE - 1);
      if (error) {
        console.error(error);
        setStatus((s) => (s === "ready" ? s : "error"));
        return;
      }
      rows.push(...(data as DrinkLog[]));
      if (data.length < PAGE) break;
    }
    loadedAt.current = Date.now();
    setLogs(rows);
    setStatus("ready");
    await signPhotos(rows.flatMap((r) => (r.photo_path ? [r.photo_path] : [])));
  }, [supabase, signPhotos]);

  useEffect(() => {
    // 開きっぱなしのPWAに戻ったとき、写真URLの期限切れと他端末での変更に追いつく
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - loadedAt.current > STALE_MS) void reload();
    };
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [reload]);

  const value = useMemo<LogsContext>(() => {
    const bucket = supabase.storage.from("sake-labels");
    const discard = (path: string) => bucket.remove([path, thumbPath(path)]);

    async function upload(photo: PreparedPhoto): Promise<string> {
      const { data } = await supabase.auth.getClaims();
      if (!data?.claims) throw new Error("ログインの期限が切れました。ログインし直してください。");
      const path = `${data.claims.sub}/${crypto.randomUUID()}.jpg`;
      const options = { contentType: "image/jpeg" };
      const uploads = await Promise.all([
        bucket.upload(path, photo.full, options),
        bucket.upload(thumbPath(path), photo.thumb, options),
      ]);
      const failed = uploads.find((u) => u.error);
      if (failed) {
        await discard(path);
        throw failed.error;
      }
      return path;
    }

    return {
      logs,
      status,
      reload,
      filters,
      setFilters: (patch) => patchFilters((f) => ({ ...f, ...patch })),
      photoUrl: (path, size = "thumb") => (path ? urls[size === "thumb" ? thumbPath(path) : path] : undefined),

      async create(input, photo) {
        const photo_path = photo && (await upload(photo));
        const { data, error } = await supabase
          .from("sake_logs")
          .insert({ ...input, photo_path })
          .select()
          .single();
        if (error) {
          if (photo_path) await discard(photo_path);
          throw error;
        }
        setLogs((prev) => [data as DrinkLog, ...prev]);
        if (photo_path) await signPhotos([photo_path]);
      },

      async update(log, input, photo) {
        const photo_path = photo ? await upload(photo) : log.photo_path;
        const { data, error } = await supabase
          .from("sake_logs")
          .update({ ...input, photo_path })
          .eq("id", log.id)
          .select()
          .single();
        if (error) {
          if (photo && photo_path) await discard(photo_path);
          throw error;
        }
        setLogs((prev) => prev.map((l) => (l.id === log.id ? (data as DrinkLog) : l)));
        if (photo && photo_path) {
          await signPhotos([photo_path]);
          if (log.photo_path) await discard(log.photo_path);
        }
      },

      async remove(log) {
        const { error } = await supabase.from("sake_logs").delete().eq("id", log.id);
        if (error) throw error;
        setLogs((prev) => prev.filter((l) => l.id !== log.id));
        if (log.photo_path) await discard(log.photo_path);
      },
    };
  }, [supabase, logs, urls, status, reload, signPhotos, filters]);

  return <Context value={value}>{children}</Context>;
}
