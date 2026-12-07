import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Flame,
  Medal,
  Radar,
  Search,
  Shield,
  Sparkles,
  Target,
} from 'lucide-react';
import { CaseVisualThumb } from '../components/CaseVisualThumb';
import { useAuth } from '../context/AuthContext';
import { OSINT_CASES } from '../data/cases';
import { fetchSubmissions, getTotalAvailableXp } from '../lib/dataStore';
import type { CaseCategory, SubmissionRecord } from '../types';

const CATEGORY_OPTIONS: { value: 'all' | CaseCategory; label: string }[] = [
  { value: 'all', label: 'Tümü' },
  { value: 'geolocation', label: 'Geolocation' },
  { value: 'sockpuppet', label: 'SOCMINT' },
  { value: 'exif', label: 'EXIF' },
  { value: 'dorking', label: 'Dorking' },
  { value: 'phishing', label: 'Oltalama' },
  { value: 'aviation', label: 'Havacılık' },
  { value: 'codeleak', label: 'Kod Sızıntısı' },
  { value: 'forensics', label: 'Adli Analiz' },
];

export function DashboardPage() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [category, setCategory] = useState<'all' | CaseCategory>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    if (!user) return;
    void fetchSubmissions(user.id).then(setSubmissions);
  }, [user]);

  const solvedIds = new Set(submissions.filter((s) => s.is_correct).map((s) => s.case_id));
  const solvedCasesCount = OSINT_CASES.filter((c) => solvedIds.has(c.id)).length;
  const solvedDrillsCount = ['drill-phishing', 'drill-dork', 'drill-decoder'].filter((id) =>
    solvedIds.has(id),
  ).length;

  const filteredCases = OSINT_CASES.filter((c) => {
    const matchCat = category === 'all' || c.category === category;
    const q = searchTerm.trim().toLowerCase();
    const matchSearch =
      !q ||
      c.title.toLowerCase().includes(q) ||
      c.summary.toLowerCase().includes(q) ||
      c.categoryLabel.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const nextUnsolved = OSINT_CASES.find((c) => !solvedIds.has(c.id)) ?? OSINT_CASES[0];
  const totalXp = getTotalAvailableXp();
  const progressPct = Math.min(100, Math.round(((user?.xp ?? 0) / totalXp) * 100));

  return (
    <div className="space-y-6">
      {/* Taktiksel Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/40 p-6 sm:p-7">
        <div className="grid lg:grid-cols-3 gap-6 items-center">
          <div className="lg:col-span-2 space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono">
              <Radar className="w-3.5 h-3.5" />
              Hoş geldin, {user?.username} · {user?.rank_title}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Dijital İstihbarat Operasyon Merkezi
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              8 gerçekçi OSINT vakasını çöz, hızlı tatbikatlarla reflekslerini test et veya kendi
              fotoğraflarını EXIF &amp; Chronolocation laboratuvarında incele.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <Link
                to={`/case/${nextUnsolved.id}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition shadow-lg shadow-emerald-950/60"
              >
                <Sparkles className="w-4 h-4" />
                Sıradaki Görev: Vaka #{String(nextUnsolved.number).padStart(2, '0')}
              </Link>
              <Link
                to="/arcade"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-semibold text-amber-300 border border-amber-500/30 transition"
              >
                <Flame className="w-4 h-4" />
                Hızlı Tatbikat &amp; Canlı Keşif
              </Link>
              <Link
                to="/exif-lab"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs font-semibold text-cyan-300 border border-cyan-500/30 transition"
              >
                <Camera className="w-4 h-4" />
                EXIF Laboratuvarı
              </Link>
            </div>
          </div>

          {/* Sağ Mini İlerleme Özeti */}
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Akademi Tamamlanma</span>
              <span className="font-mono font-bold text-emerald-400">%{progressPct}</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-emerald-300 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 text-[10px] block">Çözülen Vaka</span>
                <span className="font-bold text-white">
                  {solvedCasesCount} / {OSINT_CASES.length}
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <span className="text-slate-400 text-[10px] block">Tatbikatlar</span>
                <span className="font-bold text-amber-300">{solvedDrillsCount} / 3</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4 HUD Metrik Kartı */}
      <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Mevcut Rütbe</p>
            <p className="text-sm font-bold text-slate-100">{user?.rank_title}</p>
            <p className="text-[11px] font-mono text-emerald-400">Seviye {user?.level ?? 1}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Target className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Toplam Deneyim</p>
            <p className="text-sm font-bold text-slate-100">
              {user?.xp ?? 0} / {totalXp} XP
            </p>
            <p className="text-[11px] text-slate-400">Sonraki seviye: {150 - ((user?.xp ?? 0) % 150)} XP</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-violet-500/10 text-violet-400 border border-violet-500/20">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-400">Vaka Kapsamı</p>
            <p className="text-sm font-bold text-slate-100">8 Farklı Disiplin</p>
            <p className="text-[11px] text-slate-400">IMINT, SOCMINT, ADS-B, Git...</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 flex items-center gap-3.5">
          <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-slate-400">Rozet Koleksiyonu</p>
            <p className="text-sm font-bold text-slate-100">{user?.badges.length ?? 0} Rozet</p>
            <p className="text-[11px] text-amber-300 truncate">
              {user?.badges.length ? user.badges.join(' · ') : 'İlk görevde kazan'}
            </p>
          </div>
        </div>
      </section>

      {/* Arama & Kategori Filtresi */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-slate-100">Vaka Dosyaları ({filteredCases.length})</h2>
            <p className="text-xs text-slate-400">
              İncelemek istediğin istihbarat dosyasını seç ve kanıtları analiz et.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Vaka veya teknik ara..."
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORY_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setCategory(opt.value)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                category === opt.value
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Vaka Kartları */}
      <section className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        {filteredCases.map((c) => {
          const isSolved = solvedIds.has(c.id);
          const diffColor =
            c.difficulty === 'Kolay'
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : c.difficulty === 'Orta'
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30';

          return (
            <Link
              key={c.id}
              to={`/case/${c.id}`}
              className={`group rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition ${
                isSolved
                  ? 'bg-emerald-950/20 border-emerald-500/40 hover:border-emerald-400'
                  : 'bg-slate-900/75 border-slate-800 hover:border-emerald-500/50 hover:-translate-y-0.5'
              }`}
            >
              <div className="space-y-3">
                <CaseVisualThumb category={c.category} />

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-400">
                    #{String(c.number).padStart(2, '0')} · {c.categoryLabel}
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full border ${diffColor}`}>
                    {c.difficulty}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-100 group-hover:text-emerald-300 transition leading-snug">
                  {c.title}
                </h3>

                <p className="text-xs text-slate-400 leading-relaxed line-clamp-3">{c.summary}</p>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-mono font-semibold text-emerald-400">+{c.xpReward} XP</span>
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> ~{c.estimatedMinutes} dk
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1 text-[11px] truncate">
                    <Medal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    {c.badgeReward}
                  </span>
                  {isSolved ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Çözüldü
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-300 group-hover:text-emerald-300 shrink-0">
                      Başla
                      <ChevronRight className="w-4 h-4" />
                    </span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
