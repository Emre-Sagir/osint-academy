import { useState } from 'react';
import { CheckCircle2, Database, Key, Settings, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getSavedGeminiKey, saveGeminiKey } from '../lib/mentor';

export function SettingsPage() {
  const { isDemoMode, user } = useAuth();
  const [geminiKey, setGeminiKey] = useState(getSavedGeminiKey);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveGeminiKey(geminiKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-emerald-400" />
          Platform &amp; Yapay Zeka Ayarları
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Veritabanı bağlantı durumunu görüntüleyin ve AI OSINT Mentor yapılandırmasını yönetin.
        </p>
      </div>

      {/* Veritabanı Durumu */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" />
            Veritabanı &amp; Oturum Modu
          </h2>
          <span
            className={`text-xs px-2.5 py-1 rounded-full border ${
              isDemoMode
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
            }`}
          >
            {isDemoMode ? 'Yerel Demo Modu (localStorage)' : 'Supabase Live PostgreSQL'}
          </span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          Aktif Kullanıcı: <strong className="text-white">{user?.username}</strong> ({user?.email})
        </p>
        {isDemoMode && (
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 leading-relaxed">
            Canlı Supabase veritabanına geçmek için proje kökündeki <code>.env.example</code>{' '}
            dosyasını <code>.env</code> olarak kopyalayıp Supabase URL &amp; Anon Key değerlerinizi
            girmeniz ve <code>supabase/schema.sql</code> dosyasını Supabase SQL Editor&apos;de
            çalıştırmanız yeterlidir.
          </div>
        )}
      </div>

      {/* Gemini API BYOK */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <h2 className="text-sm font-semibold text-slate-100">
            Ücretsiz Gemini API Anahtarı (Opsiyonel BYOK)
          </h2>
        </div>
        <p className="text-xs text-slate-400 leading-relaxed">
          Supabase Edge Function henüz dağıtılmadıysa, kendi ücretsiz Google AI Studio (Gemini) API
          anahtarınızı yalnızca bu tarayıcıya kaydederek canlı LLM yanıtları alabilirsiniz. Boş
          bırakırsanız yerleşik Sokrates OSINT Mentor otomatik devreye girer.
        </p>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Key className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="AIza..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
          >
            Kaydet
          </button>
        </div>
        {saved && (
          <p className="text-xs text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            Ayar yalnızca tarayıcınıza (localStorage) kaydedildi.
          </p>
        )}
      </form>
    </div>
  );
}
