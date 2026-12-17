import React, { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MEDAN_CENTER, inMedan } from "../utils/kecamatan";

// Peta untuk memilih titik laporan: klik peta atau gunakan GPS perangkat.
export default function MapPicker({ value, onChange, focus, onToast }) {
  const elRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const changeRef = useRef(onChange);
  const toastRef = useRef(onToast);
  changeRef.current = onChange;
  toastRef.current = onToast;

  function place(lat, lng) {
    if (!inMedan(lat, lng)) {
      toastRef.current("Titik berada di luar wilayah Kota Medan.");
      return false;
    }
    changeRef.current({ lat, lng });
    return true;
  }

  useEffect(() => {
    const map = L.map(elRef.current).setView(MEDAN_CENTER, 12);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap contributors",
    }).addTo(map);
    map.on("click", (e) => place(e.latlng.lat, e.latlng.lng));
    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 0);
    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (markerRef.current) {
      map.removeLayer(markerRef.current);
      markerRef.current = null;
    }
    if (value) {
      markerRef.current = L.circleMarker([value.lat, value.lng], {
        radius: 11,
        color: "#ffffff",
        weight: 3,
        fillColor: "#005A9C",
        fillOpacity: 0.95,
      }).addTo(map);
    }
  }, [value]);

  // Saat kecamatan dipilih dan titik belum ada, pusatkan peta ke kecamatan tersebut
  useEffect(() => {
    if (focus && mapRef.current && !value) mapRef.current.setView([focus.lat, focus.lng], 14);
  }, [focus]);

  const useGps = () => {
    if (!navigator.geolocation) {
      onToast("Perangkat tidak mendukung GPS. Klik titik pada peta.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (place(latitude, longitude)) mapRef.current?.setView([latitude, longitude], 17);
      },
      () => onToast("Lokasi GPS tidak dapat diakses. Klik titik langsung pada peta."),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="map-picker">
      <div ref={elRef} className="leaflet-map-box picker" />
      <div className="map-picker-bar">
        <span>
          {value
            ? `Titik dipilih: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}`
            : "Klik peta untuk menandai titik parit / genangan."}
        </span>
        <button type="button" className="btn btn-outline btn-sm" onClick={useGps}>
          Gunakan GPS Saya
        </button>
      </div>
    </div>
  );
}
