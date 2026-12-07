import { useState } from 'react';
import {
  AlertTriangle,
  Binary,
  Calendar,
  CloudSun,
  Crosshair,
  FileCode2,
  FileText,
  GitCommit,
  KeyRound,
  Mail,
  MapPin,
  Plane,
  Search,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import {
  applyRot13,
  decodeBase64Safe,
  decodeHexSafe,
  evaluateGoogleDork,
  fetchHistoricalWeather,
} from '../lib/osintTools';
import type { CaseItem, GeolocationHotspot } from '../types';
import { LeafletMap } from './LeafletMap';

interface CaseEvidenceViewerProps {
  caseItem: CaseItem;
}

export function CaseEvidenceViewer({ caseItem }: CaseEvidenceViewerProps) {
  const [selectedHotspot, setSelectedHotspot] = useState<GeolocationHotspot | null>(
    caseItem.geolocationData?.hotspots[0] ?? null,
  );
  const [showReverseImageResult, setShowReverseImageResult] = useState(false);
  const [checkedFlags, setCheckedFlags] = useState<string[]>([]);
  const [weatherCheck, setWeatherCheck] = useState<string | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  const [dorkQuery, setDorkQuery] = useState('site:ornektech.edu.tr');
  const [b64Input, setB64Input] = useState(caseItem.phishingData?.encodedPayload ?? '');
  const [b64Output, setB64Output] = useState('');

  const [flightFilter, setFlightFilter] = useState<'all' | 'low-alt'>('all');
  const [selectedFlight, setSelectedFlight] = useState<string>(
    caseItem.aviationData?.flights[0]?.callsign ?? '',
  );

  const [selectedCommitIdx, setSelectedCommitIdx] = useState(0);

  const [forensicsInput, setForensicsInput] = useState(caseItem.forensicsData?.rot13Hint ?? '');
  const [forensicsOutput, setForensicsOutput] = useState('');

  if (caseItem.category === 'geolocation' && caseItem.geolocationData) {
    const geo = caseItem.geolocationData;
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-mono text-emerald-400 flex items-center gap-1.5">
            <Crosshair className="w-4 h-4" />
            {geo.sceneTitle}
          </span>
          <span className="text-[11px] text-slate-400">
            İncelemek için görsel üzerindeki işaretçilere tıkla
          </span>
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 select-none">
          <svg
            viewBox="0 0 800 420"
            className="w-full h-auto block"
            role="img"
            aria-label="Saha kanıtı sokak görünümü"
          >
            <defs>
              <linearGradient id="skyGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#1e293b" />
                <stop offset="60%" stopColor="#334155" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.45" />
              </linearGradient>
            </defs>
            <rect width="800" height="270" fill="url(#skyGrad)" />
            <circle cx="360" cy="76" r="28" fill="#fbbf24" opacity="0.85" />
            <rect x="0" y="240" width="220" height="35" fill="#0ea5e9" opacity="0.35" />

            <rect x="30" y="110" width="140" height="160" fill="#1e293b" stroke="#475569" />
            <rect x="180" y="85" width="160" height="185" fill="#0f172a" stroke="#475569" />
            <rect x="520" y="95" width="240" height="175" fill="#1e293b" stroke="#475569" />

            <rect x="550" y="140" width="190" height="44" rx="4" fill="#78350f" stroke="#f59e0b" />
            <text x="645" y="160" textAnchor="middle" fill="#fef3c7" fontSize="12" fontWeight="bold">
              TARİHİ ...KÖY SAHAF
            </text>
            <text x="645" y="176" textAnchor="middle" fill="#fde68a" fontSize="10">
              &amp; KİTABEVİ · 1998
            </text>

            <rect x="0" y="270" width="800" height="150" fill="#0f172a" />
            <line x1="0" y1="330" x2="800" y2="330" stroke="#94a3b8" strokeWidth="3" />
            <line x1="0" y1="350" x2="800" y2="350" stroke="#94a3b8" strokeWidth="3" />

            <rect x="145" y="120" width="66" height="42" rx="6" fill="#b91c1c" stroke="#fecaca" />
            <text x="178" y="142" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="bold">
              T3
            </text>
            <text x="178" y="156" textAnchor="middle" fill="#fee2e2" fontSize="8">
              MODA RING
            </text>
            <line x1="178" y1="162" x2="178" y2="275" stroke="#94a3b8" strokeWidth="4" />

            <rect x="350" y="255" width="175" height="65" rx="10" fill="#e2e8f0" />
            <rect x="368" y="265" width="65" height="26" rx="4" fill="#334155" />
            <circle cx="388" cy="322" r="16" fill="#020617" stroke="#64748b" strokeWidth="4" />
            <circle cx="490" cy="322" r="16" fill="#020617" stroke="#64748b" strokeWidth="4" />
            <rect x="405" y="297" width="68" height="16" rx="2" fill="#ffffff" stroke="#1e293b" />
            <rect x="405" y="297" width="12" height="16" fill="#1d4ed8" />
            <text x="444" y="309" textAnchor="middle" fill="#0f172a" fontSize="9" fontWeight="bold">
              34 KDK 812
            </text>
          </svg>

          {geo.hotspots.map((spot) => {
            const active = selectedHotspot?.id === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => setSelectedHotspot(spot)}
                style={{ left: `${spot.xPercent}%`, top: `${spot.yPercent}%` }}
                className={`-translate-x-1/2 -translate-y-1/2 absolute px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer shadow-lg ${
                  active
                    ? 'bg-emerald-500 text-slate-950 border-white scale-110'
                    : 'bg-slate-900/90 text-emerald-300 border-emerald-400/70 hover:bg-emerald-500/20'
                }`}
              >
                {spot.label}
              </button>
            );
          })}
        </div>

        {selectedHotspot && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-emerald-500/30 flex items-start gap-3">
            <MapPin className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold text-emerald-300">{selectedHotspot.label}</p>
              <p className="text-xs text-slate-300 mt-0.5">{selectedHotspot.detail}</p>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (caseItem.category === 'sockpuppet' && caseItem.sockpuppetData) {
    const sp = caseItem.sockpuppetData;
    const toggleFlag = (id: string) => {
      setCheckedFlags((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
      );
    };

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-emerald-500/30 to-cyan-500/30 border border-emerald-500/40 flex items-center justify-center font-bold text-emerald-300">
                AY
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-slate-100">{sp.displayName}</h4>
                  <span className="text-xs text-slate-400 font-mono">{sp.handle}</span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5">{sp.bio}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowReverseImageResult((v) => !v)}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 transition cursor-pointer"
            >
              {showReverseImageResult ? 'Avatar Analizini Gizle' : 'Avatarı Tersine Görsel Ara'}
            </button>
          </div>

          {showReverseImageResult && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {sp.avatarNote}
            </div>
          )}

          <div className="flex flex-wrap gap-4 text-xs text-slate-400 border-t border-slate-800 pt-3">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400" />
              Katılma Tarihi: <strong className="text-slate-200">{sp.joinedAt}</strong>
            </span>
            <span>
              Takip Edilen: <strong className="text-slate-200">{sp.following}</strong>
            </span>
            <span>
              Takipçi: <strong className="text-slate-200">{sp.followers}</strong>
            </span>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Son Gönderiler (Şüpheli gördüğün gönderileri işaretle)</span>
            <span className="text-emerald-400 font-mono">
              İşaretlenen Bayrak: {checkedFlags.length} / {sp.posts.length}
            </span>
          </div>
          {sp.posts.map((post) => {
            const marked = checkedFlags.includes(post.id);
            return (
              <div
                key={post.id}
                onClick={() => toggleFlag(post.id)}
                className={`p-3.5 rounded-xl border transition cursor-pointer ${
                  marked
                    ? 'bg-rose-500/10 border-rose-500/50'
                    : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                  <span className="font-mono">{post.date}</span>
                  <span className={marked ? 'text-rose-400 font-semibold' : 'text-slate-500'}>
                    {marked ? '🚩 Şüpheli İşaretlendi' : 'İncelemek için tıkla'}
                  </span>
                </div>
                <p className="text-sm text-slate-200">{post.text}</p>
                <p className="text-[11px] text-amber-300/90 mt-2 font-mono">{post.meta}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  if (caseItem.category === 'exif' && caseItem.exifCaseData) {
    const ex = caseItem.exifCaseData;
    const handleWeatherCheck = async () => {
      setWeatherLoading(true);
      const result = await fetchHistoricalWeather(ex.gps.lat, ex.gps.lng, '2024-07-15');
      setWeatherCheck(
        result ?? '2024-07-15 tarihinde konumda sıcaklık 24°C – 32°C, durum: Yağışsız / Açık',
      );
      setWeatherLoading(false);
    };

    return (
      <div className="space-y-4">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
            <p className="text-[11px] uppercase tracking-wider text-amber-300 font-semibold">
              Haber Ajansı İddiası
            </p>
            <p className="text-xs text-slate-200 mt-1">{ex.claim}</p>
            <p className="text-[11px] text-slate-400 mt-2">
              İddia Edilen Konum: {ex.claimedLocation}
            </p>
            <p className="text-[11px] text-slate-400">İddia Edilen Zaman: {ex.claimedDate}</p>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <p className="text-[11px] uppercase tracking-wider text-emerald-400 font-semibold">
              Çıkarılan Dijital EXIF Kanıtı
            </p>
            <div className="mt-2 space-y-1 text-xs font-mono">
              {Object.entries(ex.extracted).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-2 border-b border-slate-900 pb-0.5">
                  <span className="text-slate-400">{k}:</span>
                  <span className="text-slate-200 text-right">{String(v)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <LeafletMap
          lat={ex.gps.lat}
          lng={ex.gps.lng}
          zoom={11}
          popupText={`EXIF GPS: ${ex.gps.lat}, ${ex.gps.lng}`}
          heightClass="h-56"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <CloudSun className="w-4 h-4 text-cyan-400" />
            <span>
              {weatherCheck ?? 'Chronolocation için Open-Meteo arşivinden o günün hava durumunu sorgula.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleWeatherCheck()}
            disabled={weatherLoading}
            className="text-xs px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition cursor-pointer"
          >
            {weatherLoading ? 'Sorgulanıyor...' : 'Open-Meteo Hava Kontrolü'}
          </button>
        </div>
      </div>
    );
  }

  if (caseItem.category === 'dorking' && caseItem.dorkCaseData) {
    const dork = caseItem.dorkCaseData;
    const matches = evaluateGoogleDork(dorkQuery, dork.documents);

    return (
      <div className="space-y-4">
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-300 font-semibold flex items-center gap-1.5">
              <Search className="w-4 h-4 text-emerald-400" />
              Simüle Edilmiş Arama Motoru (Google Dork Lab)
            </span>
            <span className="text-[11px] font-mono text-slate-400">Hedef: {dork.targetDomain}</span>
          </div>
          <input
            type="text"
            value={dorkQuery}
            onChange={(e) => setDorkQuery(e.target.value)}
            placeholder="Örn: site:ornektech.edu.tr filetype:pdf bütçe"
            className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm font-mono text-emerald-300 focus:outline-none focus:border-emerald-500"
          />
          <div className="flex flex-wrap gap-1.5">
            {['site:ornektech.edu.tr', 'filetype:pdf', 'inurl:gizli', '"bütçe"'].map((op) => (
              <button
                key={op}
                type="button"
                onClick={() =>
                  setDorkQuery((prev) => (prev.includes(op) ? prev : `${prev.trim()} ${op}`.trim()))
                }
                className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer"
              >
                + {op}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs text-slate-400">Eşleşen İndeksli Sonuçlar ({matches.length})</p>
          {matches.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400">
              Sorgunla eşleşen kayıt bulunamadı. Operatörleri düzenlemeyi dene.
            </div>
          ) : (
            matches.map((doc) => (
              <div
                key={doc.id}
                className={`p-3.5 rounded-xl border ${
                  doc.secretFlag
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-slate-950 border-slate-800'
                }`}
              >
                <p className="text-[11px] font-mono text-emerald-400 truncate">{doc.url}</p>
                <h5 className="text-sm font-semibold text-slate-100 mt-0.5 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-slate-400" />
                  {doc.title}
                </h5>
                <p className="text-xs text-slate-300 mt-1">{doc.snippet}</p>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  if (caseItem.category === 'phishing' && caseItem.phishingData) {
    const ph = caseItem.phishingData;
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-slate-700 bg-slate-950 p-4 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
            <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
              <Mail className="w-4 h-4 text-rose-400" />
              E-posta Başlık (Header) İncelemesi
            </span>
            <div className="flex gap-2 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                SPF: {ph.spf}
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                DKIM: {ph.dkim}
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Domain Yaşı: {ph.domainAgeDays} gün
              </span>
            </div>
          </div>

          <div className="text-xs space-y-1 font-mono">
            <p>
              <span className="text-slate-400">Gönderen:</span>{' '}
              <span className="text-rose-300">
                {ph.fromDisplay} &lt;{ph.fromEmail}&gt;
              </span>
            </p>
            <p>
              <span className="text-slate-400">Reply-To:</span>{' '}
              <span className="text-amber-300">{ph.replyTo}</span>
            </p>
            <p>
              <span className="text-slate-400">Konu:</span>{' '}
              <span className="text-slate-200">{ph.subject}</span>
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300 space-y-2">
            <p>{ph.body}</p>
            <div className="p-2 rounded bg-slate-950 font-mono text-[11px] text-cyan-300 break-all border border-slate-800">
              Bağlantı: {ph.ctaUrl}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <KeyRound className="w-4 h-4" />
            Yerleşik Base64 / Payload Çözücü
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={b64Input}
              onChange={(e) => setB64Input(e.target.value)}
              placeholder="Base64 metnini buraya yapıştır..."
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
            />
            <button
              type="button"
              onClick={() => setB64Output(decodeBase64Safe(b64Input))}
              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
            >
              Çöz (Decode)
            </button>
          </div>
          {b64Output && (
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-200 break-all">
              Çözülen Değer: {b64Output}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (caseItem.category === 'aviation' && caseItem.aviationData) {
    const av = caseItem.aviationData;
    const flights =
      flightFilter === 'low-alt'
        ? av.flights.filter((f) => f.altitudeFt < 15000)
        : av.flights;
    const activeFlight = av.flights.find((f) => f.callsign === selectedFlight) ?? av.flights[0];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 p-3 rounded-xl border border-slate-800">
          <div className="text-xs font-mono text-cyan-300 flex items-center gap-2">
            <Plane className="w-4 h-4" />
            {av.sectorName} · {av.radarTimeUtc}
          </div>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setFlightFilter('all')}
              className={`text-[11px] px-2.5 py-1 rounded-lg border cursor-pointer ${
                flightFilter === 'all'
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              Tüm Uçuşlar ({av.flights.length})
            </button>
            <button
              type="button"
              onClick={() => setFlightFilter('low-alt')}
              className={`text-[11px] px-2.5 py-1 rounded-lg border cursor-pointer ${
                flightFilter === 'low-alt'
                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800'
              }`}
            >
              Alçak İrtifa (&lt;15.000 ft)
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-900 text-slate-400">
              <tr>
                <th className="py-2.5 px-3">Callsign</th>
                <th className="py-2.5 px-3">Uçak</th>
                <th className="py-2.5 px-3">İrtifa</th>
                <th className="py-2.5 px-3">Hız</th>
                <th className="py-2.5 px-3">Squawk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {flights.map((f) => (
                <tr
                  key={f.callsign}
                  onClick={() => setSelectedFlight(f.callsign)}
                  className={`cursor-pointer transition ${
                    activeFlight?.callsign === f.callsign
                      ? 'bg-cyan-500/15 text-white'
                      : 'hover:bg-slate-900 text-slate-300'
                  }`}
                >
                  <td className="py-2.5 px-3 font-bold text-cyan-300">{f.callsign}</td>
                  <td className="py-2.5 px-3">{f.aircraft}</td>
                  <td className="py-2.5 px-3">{f.altitudeFt.toLocaleString('tr-TR')} ft</td>
                  <td className="py-2.5 px-3">{f.speedKts} kts</td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`px-2 py-0.5 rounded ${
                        f.squawk === '7700'
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {f.squawk}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {activeFlight && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/30 text-xs space-y-1">
            <p className="font-semibold text-cyan-300">
              {activeFlight.callsign} ({activeFlight.airline}) · Kalkış: {activeFlight.origin}
            </p>
            <p className="text-slate-300 font-mono">
              Son Koordinat: {activeFlight.lastCoord} · Yön: {activeFlight.heading}°
            </p>
            <p className="text-amber-300">{activeFlight.note}</p>
          </div>
        )}
      </div>
    );
  }

  if (caseItem.category === 'codeleak' && caseItem.codeLeakData) {
    const cl = caseItem.codeLeakData;
    const activeCommit = cl.commits[selectedCommitIdx] ?? cl.commits[0];

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs font-mono">
          <span className="text-emerald-300 flex items-center gap-2">
            <FileCode2 className="w-4 h-4" />
            {cl.repoName}
          </span>
          <span className="text-slate-400">{cl.commits.length} Commit Geçmişi</span>
        </div>

        <div className="grid sm:grid-cols-5 gap-3">
          <div className="sm:col-span-2 space-y-2">
            {cl.commits.map((c, idx) => (
              <button
                key={c.hash}
                type="button"
                onClick={() => setSelectedCommitIdx(idx)}
                className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                  selectedCommitIdx === idx
                    ? 'bg-emerald-500/10 border-emerald-500/40'
                    : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono text-emerald-400">
                  <span className="flex items-center gap-1">
                    <GitCommit className="w-3.5 h-3.5" />
                    {c.hash}
                  </span>
                  <span className="text-slate-500">{c.author}</span>
                </div>
                <p className="text-xs font-medium text-slate-200 mt-1">{c.message}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 font-mono">{c.filePath}</p>
              </button>
            ))}
          </div>

          <div className="sm:col-span-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 border-b border-slate-800 pb-2">
              <span>Dosya: {activeCommit.filePath}</span>
              <span>{activeCommit.date}</span>
            </div>
            <div className="space-y-1 font-mono text-xs">
              {activeCommit.diffLines.map((line, i) => (
                <div
                  key={i}
                  className={`px-2.5 py-1 rounded ${
                    line.type === 'del'
                      ? 'bg-rose-500/15 text-rose-300'
                      : line.type === 'add'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : 'text-slate-400'
                  }`}
                >
                  {line.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (caseItem.category === 'forensics' && caseItem.forensicsData) {
    const fo = caseItem.forensicsData;
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-2 text-xs font-mono">
          <div className="flex flex-wrap justify-between gap-2 text-violet-300 border-b border-slate-800 pb-2">
            <span className="flex items-center gap-1.5 font-semibold">
              <Binary className="w-4 h-4" />
              {fo.fileName} ({fo.mimeType})
            </span>
            <span className="text-slate-400">{fo.magicBytes}</span>
          </div>
          <p className="text-[11px] text-slate-400">Ham Hex Görünümü:</p>
          <div className="bg-slate-900 rounded-lg p-3 space-y-1 text-[11px] text-slate-300 overflow-x-auto">
            {fo.hexPreview.map((row, idx) => (
              <div key={idx}>{row}</div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 pt-1">Çıkarılan ASCII Dizeleri (Strings):</p>
          <div className="flex flex-wrap gap-1.5">
            {fo.extractedStrings.map((s, idx) => (
              <span
                key={idx}
                className="px-2 py-1 rounded bg-slate-900 border border-slate-800 text-[11px] text-emerald-300"
              >
                {s}
              </span>
            ))}
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
          <p className="text-xs font-semibold text-violet-300">
            Yerleşik ROT13 / Hex / Base64 Çözücü
          </p>
          <input
            type="text"
            value={forensicsInput}
            onChange={(e) => setForensicsInput(e.target.value)}
            placeholder="Şifreli metni yapıştır..."
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-slate-200"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setForensicsOutput(applyRot13(forensicsInput))}
              className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
            >
              ROT13 Çöz
            </button>
            <button
              type="button"
              onClick={() => setForensicsOutput(decodeHexSafe(forensicsInput))}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 cursor-pointer"
            >
              Hex Çöz
            </button>
            <button
              type="button"
              onClick={() => setForensicsOutput(decodeBase64Safe(forensicsInput))}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 cursor-pointer"
            >
              Base64 Çöz
            </button>
          </div>
          {forensicsOutput && (
            <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs font-mono text-emerald-200">
              Çözüm: {forensicsOutput}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
      <ShieldAlert className="w-4 h-4" />
      <UserCheck className="w-4 h-4" />
      Vaka verisi yükleniyor...
    </div>
  );
}
