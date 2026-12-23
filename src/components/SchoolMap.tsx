import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * SchoolMap — peta Leaflet + OpenStreetMap (dengan atribusi) untuk halaman
 * Kontak dan bagian Lokasi di beranda.
 *
 * Mode tampil: menampilkan pin lokasi sekolah (circle marker + popup nama).
 * Mode admin (editable): klik/tap peta untuk memindahkan pin, nilai baru
 * dikirim lewat onPick untuk disimpan di Admin → Brand → Lokasi.
 */
type SchoolMapProps = {
  lat: number;
  lng: number;
  name: string;
  height?: string;
  editable?: boolean;
  onPick?: (lat: number, lng: number) => void;
};

export default function SchoolMap({ lat, lng, name, height = '320px', editable = false, onPick }: SchoolMapProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const onPickRef = useRef(onPick);
  onPickRef.current = onPick;

  useEffect(() => {
    const host = hostRef.current;
    if (!host || mapRef.current) return;

    const map = L.map(host, {
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([lat, lng], 17);
    mapRef.current = map;

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(map);

    const marker = L.circleMarker([lat, lng], {
      radius: 10,
      color: '#0A2038',
      weight: 2,
      fillColor: '#E8B923',
      fillOpacity: 0.92,
    }).addTo(map);
    const popupHost = document.createElement('div');
    popupHost.textContent = name;
    marker.bindPopup(popupHost);
    markerRef.current = marker;

    if (editable) {
      map.on('click', (e: L.LeafletMouseEvent) => {
        const { lat: la, lng: ln } = e.latlng;
        markerRef.current?.setLatLng([la, ln]);
        onPickRef.current?.(Number(la.toFixed(6)), Number(ln.toFixed(6)));
      });
    }

    // Leaflet butuh ukuran kontainer stabil; panggil invalidateSize setelah mount.
    const t = window.setTimeout(() => map.invalidateSize(), 120);
    const onResize = () => map.invalidateSize();
    window.addEventListener('resize', onResize);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('resize', onResize);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Perbarui posisi pin saat koordinat berubah dari admin.
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([lat, lng]);
    if (!editable) map.setView([lat, lng], 17);
  }, [lat, lng, editable]);

  return (
    <div className="relative overflow-hidden">
      <div ref={hostRef} style={{ height, width: '100%' }} role="application" aria-label={`Peta lokasi ${name}`} />
      {editable && (
        <p className="pointer-events-none absolute inset-x-0 bottom-0 bg-navy-deep/70 px-3 py-1.5 text-center text-[11px] font-semibold text-white">
          Ketuk peta untuk memindahkan pin lokasi sekolah
        </p>
      )}
    </div>
  );
}

export const routeUrl = (lat: number | string, lng: number | string) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
