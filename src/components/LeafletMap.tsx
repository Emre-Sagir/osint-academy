import { useEffect, useRef } from 'react';
import L from 'leaflet';

interface LeafletMapProps {
  lat: number;
  lng: number;
  zoom?: number;
  popupText?: string;
  heightClass?: string;
}

export function LeafletMap({
  lat,
  lng,
  zoom = 13,
  popupText = 'Tespit Edilen Konum',
  heightClass = 'h-64',
}: LeafletMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current).setView([lat, lng], zoom);
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap katkıda bulunanları',
      maxZoom: 19,
    }).addTo(map);

    const customIcon = L.divIcon({
      className: 'custom-osint-pin',
      html: `<div style="width:18px;height:18px;border-radius:9999px;background:#10b981;border:3px solid #ecfdf5;box-shadow:0 0 14px rgba(16,185,129,0.9);"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    L.marker([lat, lng], { icon: customIcon }).addTo(map).bindPopup(popupText).openPopup();

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [lat, lng, zoom, popupText]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl overflow-hidden border border-slate-800 z-0`}
    />
  );
}
