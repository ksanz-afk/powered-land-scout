"use client";

import { useEffect, useRef, useState } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// USGS National Map aerial imagery: public domain (US Government work).
const IMAGERY = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}";

maplibregl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");

type Point = { lat: number; lng: number };

export function SatelliteMap({
  parcel,
  substation,
  label,
  height = 440,
}: {
  parcel: Point;
  substation?: Point | null;
  label: string;
  height?: number;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!container.current) return;
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container: container.current,
        style: {
          version: 8,
          sources: {
            imagery: {
              type: "raster",
              tiles: [IMAGERY],
              tileSize: 256,
              maxzoom: 16,
              attribution: "Imagery: USGS The National Map",
            },
          },
          layers: [{ id: "imagery", type: "raster", source: "imagery" }],
        },
        center: [parcel.lng, parcel.lat],
        zoom: 13,
        attributionControl: { compact: true },
        cooperativeGestures: true,
      });
    } catch {
      queueMicrotask(() => setFailed(true));
      return;
    }
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

    const pin = (color: string, text: string) => {
      const el = document.createElement("div");
      el.className = "flex items-center gap-2";
      el.innerHTML =
        `<span style="width:14px;height:14px;border-radius:999px;background:${color};box-shadow:0 0 0 3px #fff,0 0 0 6px ${color}55;display:block"></span>` +
        `<span style="background:rgba(255,255,255,.92);border-radius:999px;padding:2px 10px;font:600 12px system-ui;color:#1d1d1f;white-space:nowrap">${text}</span>`;
      return el;
    };
    new maplibregl.Marker({ element: pin("#1F6F64", label), anchor: "left" })
      .setLngLat([parcel.lng, parcel.lat])
      .addTo(map);

    if (substation) {
      new maplibregl.Marker({ element: pin("#C9831F", "Substation"), anchor: "left" })
        .setLngLat([substation.lng, substation.lat])
        .addTo(map);
      map.on("load", () => {
        map.addSource("link", {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: [[parcel.lng, parcel.lat], [substation.lng, substation.lat]] },
          },
        });
        map.addLayer({
          id: "link",
          type: "line",
          source: "link",
          paint: { "line-color": "#ffffff", "line-width": 2.5, "line-dasharray": [2, 1.5] },
        });
      });
      const bounds = new maplibregl.LngLatBounds([parcel.lng, parcel.lat], [parcel.lng, parcel.lat]);
      bounds.extend([substation.lng, substation.lat]);
      map.fitBounds(bounds, { padding: 120, maxZoom: 15, duration: 0 });
    }
    return () => map.remove();
  }, [parcel, substation, label]);

  if (failed) {
    return (
      <div
        className="flex w-full items-center justify-center rounded-[28px] bg-black/[0.03] text-sm text-muted-foreground ring-1 ring-black/5"
        style={{ height }}
      >
        The aerial view needs WebGL, which this browser doesn&rsquo;t support.
      </div>
    );
  }
  return <div ref={container} className="w-full overflow-hidden rounded-[28px] ring-1 ring-black/5" style={{ height }} />;
}
