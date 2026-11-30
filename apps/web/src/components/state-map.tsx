"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

import { POWER_RAMP as RAMP } from "@/lib/ramp";

maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");


export function StateMap({ geojsonUrl, explorable }: { geojsonUrl: string; explorable: string[] }) {
  const container = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: container.current,
        style: "https://tiles.openfreemap.org/styles/positron",
        center: [-99.5, 31.2],
        zoom: 4.9,
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 8 });
    map.on("load", () => {
      map.addSource("counties", { type: "geojson", data: geojsonUrl });
      map.addLayer({
        id: "fill",
        type: "fill",
        source: "counties",
        paint: {
          "fill-color": ["step", ["get", "power_index"], ...RAMP.flatMap(([v, c], i) => (i === 0 ? [c] : [v, c]))] as unknown as string,
          "fill-opacity": 0.85,
        },
      });
      map.addLayer({ id: "line", type: "line", source: "counties", paint: { "line-color": "#ffffff", "line-width": 0.6 } });
      map.addLayer({
        id: "analyzed",
        type: "line",
        source: "counties",
        filter: ["in", ["get", "fips"], ["literal", explorable]],
        paint: { "line-color": "#1d1d1f", "line-width": 2.5 },
      });
      map.on("mousemove", "fill", (e) => {
        const p = e.features?.[0]?.properties as Record<string, number | string> | undefined;
        if (!p) return;
        map.getCanvas().style.cursor = explorable.includes(String(p.fips)) ? "pointer" : "";
        popup
          .setLngLat(e.lngLat)
          .setHTML(
            `<div style="font:600 13px system-ui">${p.name} County</div>` +
              `<div style="font:12px system-ui;color:#52514e">Grid access ${p.power_index} · ${p.substations_345kv} at 345 kV+ · ${p.substations_115kv} at 115 kV+${String(p.metro) === "true" ? " · metro core" : ""}</div>` +
              (explorable.includes(String(p.fips)) ? `<div style="font:12px system-ui;color:#2a78d6;margin-top:2px">Analyzed · click to explore</div>` : ""),
          )
          .addTo(map);
      });
      map.on("mouseleave", "fill", () => popup.remove());
      map.on("click", "fill", (e) => {
        const fips = String(e.features?.[0]?.properties?.fips ?? "");
        if (explorable.includes(fips)) router.push(`/explore/${fips}`);
      });
    });
    return () => map.remove();
  }, [geojsonUrl, explorable, router]);

  if (failed) return null;
  return <div ref={container} className="h-[560px] w-full overflow-hidden rounded-[36px] ring-1 ring-black/5" />;
}
