import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CloudSun,
  Database,
  Info,
  MapPin,
  Save,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { LeafletMap } from '../components/LeafletMap';
import { useAuth } from '../context/AuthContext';
import {
  createExifLog,
  deleteExifLog,
  fetchExifLogs,
  updateExifLogNotes,
} from '../lib/dataStore';
import {
  computeSha256,
  extractExifFromFile,
  fetchHistoricalWeather,
  reverseGeocode,
  type ExtractedExifResult,
} from '../lib/osintTools';
import type { ExifLabRecord } from '../types';

export function ExifLabPage() {
  const { user } = useAuth();
  const [analyzing, setAnalyzing] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [fileHash, setFileHash] = useState<string>('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [exifResult, setExifResult] = useState<ExtractedExifResult | null>(null);
  const [locationName, setLocationName] = useState<string | null>(null);
  const [weatherSummary, setWeatherSummary] = useState<string | null>(null);
  const [analystNotes, setAnalystNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const [savedLogs, setSavedLogs] = useState<ExifLabRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingNote, setEditingNote] = useState('');

  useEffect(() => {
    if (!user) return;
    void fetchExifLogs(user.id).then(setSavedLogs);
  }, [user]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzing(true);
    setFileName(file.name);
    setLocationName(null);
    setWeatherSummary(null);
    setPreviewUrl(URL.createObjectURL(file));

    try {
      const [hash, parsed] = await Promise.all([
        computeSha256(file),
        extractExifFromFile(file),
      ]);
      setFileHash(hash);
      setExifResult(parsed);

      if (parsed.latitude !== null && parsed.longitude !== null) {
        const addr = await reverseGeocode(parsed.latitude, parsed.longitude);
        setLocationName(addr);

        if (parsed.dateTime) {
          const weather = await fetchHistoricalWeather(
            parsed.latitude,
            parsed.longitude,
            parsed.dateTime,
          );
          setWeatherSummary(weather);
        }
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveRecord = async () => {
    if (!user || !exifResult || !fileName) return;
    setSaving(true);
    try {
      const created = await createExifLog(user.id, {
        file_name: fileName,
        file_hash: fileHash,
        latitude: exifResult.latitude,
        longitude: exifResult.longitude,
        location_name: locationName,
        weather_summary: weatherSummary,
        exif_json: exifResult.raw,
        analyst_notes: analystNotes,
      });
      setSavedLogs((prev) => [created, ...prev]);
      setAnalystNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteExifLog(id);
    setSavedLogs((prev) => prev.filter((item) => item.id !== id));
  };

  const handleUpdateNote = async (id: string) => {
    await updateExifLogNotes(id, editingNote);
    setSavedLogs((prev) =>
      prev.map((item) => (item.id === id ? { ...item, analyst_notes: editingNote } : item)),
    );
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Camera className="w-5 h-5 text-emerald-400" />
            Gerçek Zamanlı EXIF &amp; Chronolocation Laboratuvarı
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Kendi fotoğrafını tarayıcıda analiz et: SHA-256 parmak izi, kamera meta verisi,
            OpenStreetMap konumu ve Open-Meteo tarihi hava durumu çıkarılır.
          </p>
        </div>
      </div>

      {/* Yükleme Alanı */}
      <label className="block rounded-2xl border-2 border-dashed border-slate-700 hover:border-emerald-500/60 bg-slate-900/60 p-8 text-center cursor-pointer transition">
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          onChange={(e) => void handleFileChange(e)}
          className="hidden"
        />
        <Upload className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
        <p className="text-sm font-semibold text-slate-200">
          {analyzing
            ? 'Fotoğraf analiz ediliyor...'
            : 'Analiz için fotoğraf seçin (JPEG / PNG / WEBP)'}
        </p>
        <p className="text-xs text-slate-400 mt-1">
          Dosya sunucuya yüklenmez; tüm EXIF çıkarımı tarayıcınızda yerel olarak yapılır.
        </p>
      </label>

      {/* Analiz Sonucu */}
      {exifResult && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
            <div className="flex items-start gap-4">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt={fileName}
                  className="w-24 h-24 rounded-xl object-cover border border-slate-700 shrink-0"
                />
              )}
              <div className="min-w-0 space-y-1">
                <h2 className="text-sm font-bold text-white truncate">{fileName}</h2>
                <p className="text-[11px] font-mono text-slate-400 break-all">
                  SHA-256: {fileHash}
                </p>
                {exifResult.make && (
                  <p className="text-xs text-emerald-300">
                    Cihaz: {exifResult.make} {exifResult.model ?? ''}
                  </p>
                )}
                {exifResult.dateTime && (
                  <p className="text-xs text-slate-300">Çekim Tarihi: {exifResult.dateTime}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {exifResult.findings.map((f, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    f.level === 'danger'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-200'
                      : f.level === 'warning'
                        ? 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                        : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                  }`}
                >
                  {f.level === 'danger' ? (
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : f.level === 'warning' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{f.message}</span>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="text-xs font-semibold text-slate-300 block">
                Analist Notu (Veritabanına Kaydet)
              </label>
              <textarea
                rows={2}
                value={analystNotes}
                onChange={(e) => setAnalystNotes(e.target.value)}
                placeholder="Bu görsel hakkındaki doğrulama notunuz..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-slate-200"
              />
              <button
                type="button"
                onClick={() => void handleSaveRecord()}
                disabled={saving}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Kaydediliyor...' : 'Analizi Veritabanına Kaydet'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-400" />
              Konum &amp; Tarihsel Hava Doğrulaması
            </h3>

            {exifResult.latitude !== null && exifResult.longitude !== null ? (
              <>
                <LeafletMap
                  lat={exifResult.latitude}
                  lng={exifResult.longitude}
                  popupText={locationName ?? fileName}
                  heightClass="h-64"
                />
                {locationName && (
                  <p className="text-xs text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <strong>Açık Adres (Nominatim):</strong> {locationName}
                  </p>
                )}
                {weatherSummary && (
                  <div className="flex items-center gap-2 text-xs text-cyan-200 bg-cyan-500/10 p-3 rounded-xl border border-cyan-500/30">
                    <CloudSun className="w-4 h-4 shrink-0" />
                    <span>{weatherSummary}</span>
                  </div>
                )}
              </>
            ) : (
              <div className="h-64 rounded-xl border border-slate-800 bg-slate-950 flex flex-col items-center justify-center p-6 text-center text-xs text-slate-400 gap-2">
                <MapPin className="w-6 h-6 text-slate-600" />
                <p>Bu görselin içinde GPS koordinatı bulunamadı.</p>
                <p className="text-[11px] text-slate-500">
                  İpucu: Telefon kamerasıyla doğrudan çekilmiş orijinal bir JPEG dosyası yüklersen
                  konum ve o günün hava durumu otomatik çıkarılır.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Kaydedilen Analizler Listesi (CRUD Read / Update / Delete) */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-100 flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            Kayıtlı Laboratuvar İncelemelerin ({savedLogs.length})
          </h2>
        </div>

        {savedLogs.length === 0 ? (
          <p className="text-xs text-slate-400">
            Henüz kaydedilmiş bir EXIF incelemen yok. Yukarıdan bir görsel analiz edip kaydedebilirsin.
          </p>
        ) : (
          <div className="space-y-3">
            {savedLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-100">{log.file_name}</p>
                    <p className="text-[11px] font-mono text-slate-500">
                      SHA-256: {log.file_hash.slice(0, 24)}...
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(log.id);
                        setEditingNote(log.analyst_notes);
                      }}
                      className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                    >
                      Notu Düzenle
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(log.id)}
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                      title="Kaydı Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {log.location_name && (
                  <p className="text-xs text-emerald-300">Konum: {log.location_name}</p>
                )}
                {log.weather_summary && (
                  <p className="text-xs text-cyan-300">Hava: {log.weather_summary}</p>
                )}

                {editingId === log.id ? (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={editingNote}
                      onChange={(e) => setEditingNote(e.target.value)}
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => void handleUpdateNote(log.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs text-white cursor-pointer"
                    >
                      Kaydet
                    </button>
                  </div>
                ) : (
                  log.analyst_notes && (
                    <p className="text-xs text-slate-300 bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                      Not: {log.analyst_notes}
                    </p>
                  )
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
