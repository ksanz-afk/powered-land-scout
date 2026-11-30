"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");

type County = { fips: string; name: string; state: string; lat: number; lng: number; energy: number | null };

export function HomeMap({ counties }: { counties: County[] }) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: container.current,
        style: "https://tiles.openfreemap.org/styles/positron",
        center: [-96, 38],
        zoom: 3.2,
        interactive: false,
        attributionControl: { compact: true },
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    for (const c of counties) {
      const el = document.createElement("a");
      el.href = `/explore/${c.fips}`;
      el.className = "pls-pin";
      el.setAttribute("aria-label", `${c.name}, ${c.state}`);
      el.innerHTML =
        `<span class="pls-pulse"></span><span class="pls-dot"></span>` +
        `<span class="pls-label">${c.name.replace(" County", "")}, ${c.state}${c.energy !== null ? ` · Energy ${c.energy}` : ""}</span>`;
      new maplibregl.Marker({ element: el }).setLngLat([c.lng, c.lat]).addTo(map);
    }
    return () => map.remove();
  }, [counties]);

  if (failed) return null;
  return <div ref={container} className="h-[420px] w-full overflow-hidden rounded-[36px] ring-1 ring-black/5" />;
}
