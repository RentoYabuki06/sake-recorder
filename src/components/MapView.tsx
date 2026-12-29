"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatDate, groupBy } from "@/lib/logs";
import type { DrinkLog } from "@/lib/types";
import { pinIcon, useLeaflet } from "./LeafletMap";

type Mode = "place" | "origin";

const MODES = [
  { id: "place", label: "飲んだ場所" },
  { id: "origin", label: "産地" },
] as const;

function position(log: DrinkLog, mode: Mode): [number, number] | null {
  const lat = mode === "place" ? log.place_lat : log.origin_lat;
  const lng = mode === "place" ? log.place_lng : log.origin_lng;
  return lat === null || lng === null ? null : [lat, lng];
}

export function MapView({ logs }: { logs: DrinkLog[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("place");
  const { ref, ready } = useLeaflet();
  const located = logs.filter((l) => position(l, mode));

  useEffect(() => {
    if (!ready) return;
    const { L, map } = ready;
    const layer = L.layerGroup().addTo(map);
    const withPosition = logs.filter((l) => position(l, mode));

    // ほぼ同じ場所(約100m)の記録は1本のピンにまとめる
    const groups = groupBy(withPosition, (l) => position(l, mode)!.map((n) => n.toFixed(3)).join());
    for (const group of groups.values()) {
      const popup = document.createElement("div");
      popup.className = "grid max-h-56 gap-2 overflow-y-auto";
      const heading = mode === "place" ? group[0].place_name : (group[0].region ?? group[0].country);
      if (heading) {
        const p = document.createElement("strong");
        p.textContent = heading;
        popup.append(p);
      }
      for (const l of group) {
        const a = document.createElement("a");
        a.className = "map-link underline";
        a.href = `/log/${l.id}`;
        a.textContent = `${l.name}${l.rating ? ` ★${l.rating}` : ""}(${formatDate(l.drank_on)})`;
        a.onclick = (e) => {
          e.preventDefault();
          router.push(a.href);
        };
        popup.append(a);
      }
      L.marker(position(group[0], mode)!, {
        icon: pinIcon(L, `var(--c-${group[0].category})`, String(group.length)),
        title: group.map((l) => l.name).join("、"),
      })
        .bindPopup(popup)
        .addTo(layer);
    }
    if (withPosition.length) {
      map.fitBounds(L.latLngBounds(withPosition.map((l) => position(l, mode)!)), { padding: [48, 48], maxZoom: 14 });
    }
    return () => {
      layer.remove();
    };
  }, [ready, logs, mode, router]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div role="group" aria-label="地図に表示する場所" className="flex gap-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`btn ${mode === m.id ? "btn-main" : ""}`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">
          {located.length
            ? mode === "origin" && "産地の位置はAIによるおおよその目安です。"
            : mode === "place"
              ? "場所つきの記録がありません。記録の編集画面で場所を追加できます。"
              : "産地の位置が分かる記録がありません。"}
        </p>
      </div>
      <div ref={ref} className="h-[62dvh] rounded-xl border border-line" />
    </div>
  );
}
