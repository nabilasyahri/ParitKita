import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MEDAN_CENTER } from "../utils/kecamatan";

const SEVERITY_COLOR = { Ringan: "#16a34a", Sedang: "#d97706", Parah: "#dc2626" };

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Peta nyata (OpenStreetMap). Warna titik = tingkat keparahan; titik pudar = sudah selesai.
export default function MapView({ reports, onSelect }) {
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const selectRef = useRef(onSelect);
  selectRef.current = onSelect;

  useEffect(() => {
    const map = L.map(elRef.current, { scrollWheelZoom: true }).setView(MEDAN_CENTER, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 0);
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();

    reports.forEach((r) => {
      if (typeof r.lat !== "number" || typeof r.lng !== "number") return;
      const done = r.status === "Selesai";
      const marker = L.circleMarker([r.lat, r.lng], {
        radius: done ? 8 : 11,
        color: "#ffffff",
        weight: 2,
        fillColor: SEVERITY_COLOR[r.keparahan] || "#d97706",
        fillOpacity: done ? 0.35 : 0.92,
      });
      marker.bindTooltip(
        `<strong>${esc(r.jalan)}</strong><br>${esc(r.kecamatan)}<br>${esc(r.kategori)} • ${esc(r.keparahan)}<br><em>${esc(r.status)}</em>`
      );
      marker.on("click", () => selectRef.current(r.id));
      layer.addLayer(marker);
    });
  }, [reports]);

  return <div ref={elRef} className="leaflet-map-box" />;
}
