"use client";

import { useEffect, useRef, useState } from "react";
import { pinIcon, useLeaflet } from "./LeafletMap";

type Point = { lat: number; lng: number };

function PickerMap({ value, onChange }: { value: Point | null; onChange: (p: Point) => void }) {
  const { ref, ready } = useLeaflet();
  const change = useRef(onChange);
  useEffect(() => {
    change.current = onChange;
  });

  useEffect(() => {
    if (!ready) return;
    ready.map.on("click", (e) => {
      const p = e.latlng.wrap();
      change.current({ lat: p.lat, lng: p.lng });
    });
  }, [ready]);

  const lat = value?.lat;
  const lng = value?.lng;
  useEffect(() => {
    if (!ready || lat === undefined || lng === undefined) return;
    const { L, map } = ready;
    const marker = L.marker([lat, lng], { icon: pinIcon(L, "var(--ai)", "") }).addTo(map);
    map.setView([lat, lng], Math.max(map.getZoom(), 15));
    return () => {
      marker.remove();
    };
  }, [ready, lat, lng]);

  return <div ref={ref} className="h-60 rounded-lg border border-line" />;
}

export function PlacePicker({ value, onChange }: { value: Point | null; onChange: (p: Point | null) => void }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");

  function locate() {
    setMessage("現在地を調べています…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setMessage("");
        onChange({ lat: coords.latitude, lng: coords.longitude });
        setOpen(true);
      },
      () => {
        setMessage("現在地を取得できませんでした。地図をタップして選んでください。");
        setOpen(true);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn" onClick={locate}>
          現在地を使う
        </button>
        <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "地図を閉じる" : value ? "地図で確認" : "地図で選ぶ"}
        </button>
        {value && (
          <button type="button" className="btn" onClick={() => onChange(null)}>
            位置を消す
          </button>
        )}
      </div>
      <p role="status" className="text-xs text-muted">
        {message || (value ? "地図上の位置を記録します。" : "")}
      </p>
      {open && <PickerMap value={value} onChange={onChange} />}
    </div>
  );
}
