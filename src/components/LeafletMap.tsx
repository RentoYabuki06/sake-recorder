"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef, useState } from "react";

const JAPAN: [number, number] = [36.5, 137.5];

/** Leafletはブラウザ専用なので、表示時に読み込んで地図を1つ用意する */
export function useLeaflet() {
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState<{ L: typeof Leaflet; map: Leaflet.Map } | null>(null);

  useEffect(() => {
    let map: Leaflet.Map | undefined;
    let cancelled = false;
    void import("leaflet").then((module) => {
      if (cancelled || !ref.current) return;
      const L = module.default as typeof Leaflet;
      map = L.map(ref.current).setView(JAPAN, 5);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      setReady({ L, map });
    });
    return () => {
      cancelled = true;
      map?.remove();
    };
  }, []);

  return { ref, ready };
}

export function pinIcon(L: typeof Leaflet, color: string, label: string) {
  const el = document.createElement("span");
  el.className = "pin size-8";
  el.style.setProperty("--pin", color);
  el.textContent = label;
  return L.divIcon({ html: el, className: "", iconSize: [32, 32], iconAnchor: [16, 16], popupAnchor: [0, -14] });
}
