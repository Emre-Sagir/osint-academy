import { useState } from 'react';
import {
  Award,
  Binary,
  CheckCircle2,
  Flame,
  Globe,
  MailWarning,
  Search,
  Sparkles,
  Terminal,
  UserSearch,
  XCircle,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  DECODER_DRILL_PUZZLES,
  DORK_DRILL_TASKS,
  PHISHING_DRILL_ROUNDS,
} from '../data/drills';
import { submitCaseAnswer } from '../lib/dataStore';
import {
  applyRot13,
  decodeBase64Safe,
  decodeHexSafe,
  encodeBase64Safe,
  encodeHexSafe,
  lookupDnsOverHttps,
  lookupGitHubUser,
  normalizeAnswer,
  type DnsRecordResult,
  type GitHubUserRecon,
} from '../lib/osintTools';

type ArcadeTab = 'phishing' | 'dork' | 'decoder' | 'recon';

export function ArcadePage() {
  const { user, applyLocalProfileUpdate } = useAuth();
  const [activeTab, setActiveTab] = useState<ArcadeTab>('phishing');
  const [rewardBanner, setRewardBanner] = useState<string | null>(null);

  // 1. Oltalama Hız Testi state
  const [phIdx, setPhIdx] = useState(0);
  const [phScore, setPhScore] = useState(0);
  const [phFeedback, setPhFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const [phFinished, setPhFinished] = useState(false);

  // 2. Dork Sprint state
  const [dorkIdx, setDorkIdx] = useState(0);
  const [dorkInput, setDorkInput] = useState('');
  const [dorkSolvedCount, setDorkSolvedCount] = useState(0);
  const [dorkFeedback, setDorkFeedback] = useState<string | null>(null);

  // 3. CyberDecoder state
  const [toolText, setToolText] = useState('OSINT Akademi 2026');
  const [toolResult, setToolResult] = useState('');
  const [unixInput, setUnixInput] = useState('1765094400');
  const [decAnswers, setDecAnswers] = useState<Record<string, string>>({});
  const [decSolved, setDecSolved] = useState<string[]>([]);

  // 4. Canlı Pasif Keşif state
  const [domainInput, setDomainInput] = useState('github.com');
  const [dnsLoading, setDnsLoading] = useState(false);
  const [dnsResults, setDnsResults] = useState<DnsRecordResult[] | null>(null);
  const [ghInput, setGhInput] = useState('torvalds');
  const [ghLoading, setGhLoading] = useState(false);
  const [ghResult, setGhResult] = useState<GitHubUserRecon | null>(null);
  const [ghError, setGhError] = useState<string | null>(null);

  const claimDrillReward = async (drillId: string, label: string) => {
    if (!user) return;
    try {
      const res = await submitCaseAnswer({
        user,
        caseId: drillId,
        answer: 'completed',
        hintsUsed: 0,
      });
      applyLocalProfileUpdate({
        xp: res.total_xp,
        level: res.level,
        rank_title: res.rank_title,
        badges: res.badges,
      });
      setRewardBanner(
        res.xp_earned > 0
          ? `${label} tamamlandı! +${res.xp_earned} XP ve yeni rozet kazandın.`
          : `${label} tamamlandı! (Bu tatbikatın XP ödülünü daha önce almıştın.)`,
      );
    } catch {
      // Sessiz geç
    }
  };

  const handlePhishingChoice = (guessPhishing: boolean) => {
    const current = PHISHING_DRILL_ROUNDS[phIdx];
    const isCorrect = current.isPhishing === guessPhishing;
    const nextScore = isCorrect ? phScore + 1 : phScore;
    if (isCorrect) setPhScore(nextScore);
    setPhFeedback({ correct: isCorrect, text: current.reason });

    setTimeout(() => {
      setPhFeedback(null);
      if (phIdx + 1 < PHISHING_DRILL_ROUNDS.length) {
        setPhIdx((i) => i + 1);
      } else {
        setPhFinished(true);
        if (nextScore >= 4) {
          void claimDrillReward('drill-phishing', 'Oltalama Hız Testi');
        }
      }
    }, 1500);
  };

  const handleDorkCheck = (e: React.FormEvent) => {
    e.preventDefault();
    const task = DORK_DRILL_TASKS[dorkIdx];
    const lower = dorkInput.toLowerCase();
    const ok = task.requiredTokens.every((t) => lower.includes(t.toLowerCase()));
    if (!ok) {
      setDorkFeedback(`Eksik operatör! İpucu: ${task.hint}`);
      return;
    }

    const nextCount = dorkSolvedCount + 1;
    setDorkSolvedCount(nextCount);
    setDorkFeedback('Harika sorgu! Doğru operatörler kullanıldı.');
    setTimeout(() => {
      setDorkFeedback(null);
      setDorkInput('');
      if (dorkIdx + 1 < DORK_DRILL_TASKS.length) {
        setDorkIdx((i) => i + 1);
      } else {
        void claimDrillReward('drill-dork', 'Google Dork Sprint');
      }
    }, 1000);
  };

  const handleDecoderPuzzle = (id: string, expected: string) => {
    const guess = normalizeAnswer(decAnswers[id] ?? '');
    if (guess === normalizeAnswer(expected)) {
      const next = decSolved.includes(id) ? decSolved : [...decSolved, id];
      setDecSolved(next);
      if (next.length === DECODER_DRILL_PUZZLES.length) {
        void claimDrillReward('drill-decoder', 'CyberDecoder Atölyesi');
      }
    }
  };

  const handleDnsLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setDnsLoading(true);
    try {
      const res = await lookupDnsOverHttps(domainInput);
      setDnsResults(res);
    } finally {
      setDnsLoading(false);
    }
  };

  const handleGhLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setGhLoading(true);
    setGhError(null);
    try {
      const res = await lookupGitHubUser(ghInput);
      if (!res) setGhError('GitHub kullanıcısı bulunamadı veya API limitine ulaşıldı.');
      setGhResult(res);
    } finally {
      setGhLoading(false);
    }
  };

  const tabs: { id: ArcadeTab; label: string; icon: React.ReactNode; badge?: string }[] = [
    {
      id: 'phishing',
      label: 'Oltalama Hız Testi',
      icon: <MailWarning className="w-4 h-4" />,
      badge: '+75 XP',
    },
    {
      id: 'dork',
      label: 'Google Dork Sprint',
      icon: <Search className="w-4 h-4" />,
      badge: '+75 XP',
    },
    {
      id: 'decoder',
      label: 'CyberDecoder Atölyesi',
      icon: <Binary className="w-4 h-4" />,
      badge: '+75 XP',
    },
    {
      id: 'recon',
      label: 'Canlı Pasif Keşif',
      icon: <Globe className="w-4 h-4" />,
      badge: 'Canlı API',
    },
  ];

  const unixDatePreview = (() => {
    const num = Number(unixInput);
    if (!Number.isFinite(num) || unixInput.trim() === '') return 'Geçersiz timestamp';
    const ms = num < 1e12 ? num * 1000 : num;
    return new Date(ms).toLocaleString('tr-TR', { timeZoneName: 'short' });
  })();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-emerald-500/25 bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/40 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
            <Flame className="w-3.5 h-3.5" />
            Tatbikat &amp; Canlı Araçlar Merkezi
          </div>
          <h1 className="text-2xl font-bold text-white">Hızlı OSINT Etkinlikleri &amp; Lab</h1>
          <p className="text-xs text-slate-300 max-w-2xl">
            Uzun vakaların yanında hızlı refleks testleri, kod/şifre çözme atölyesi ve ücretsiz
            açık API&apos;lerle canlı domain/kullanıcı keşfi yap.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 rounded-xl">
          <Zap className="w-4 h-4 text-amber-400" />
          <span className="text-slate-300">Tatbikat Ödülü:</span>
          <span className="text-emerald-400 font-bold">225 XP + 3 Rozet</span>
        </div>
      </div>

      {rewardBanner && (
        <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-sm text-emerald-200 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2 font-semibold">
            <Award className="w-5 h-5 text-amber-400" />
            {rewardBanner}
          </span>
          <button
            type="button"
            onClick={() => setRewardBanner(null)}
            className="text-xs text-emerald-300 underline cursor-pointer"
          >
            Kapat
          </button>
        </div>
      )}

      {/* Sekme Barı */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
              activeTab === tab.id
                ? 'bg-emerald-500/15 border-emerald-500/50 text-white shadow-lg shadow-emerald-950/30'
                : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <span className="flex items-center gap-2 text-xs font-semibold">
              <span className={activeTab === tab.id ? 'text-emerald-400' : 'text-slate-500'}>
                {tab.icon}
              </span>
              {tab.label}
            </span>
            {tab.badge && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-emerald-300 shrink-0">
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* 1. OLTALAMA HIZ TESTİ */}
      {activeTab === 'phishing' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-5">
          {!phFinished ? (
            <>
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">
                  Tur {phIdx + 1} / {PHISHING_DRILL_ROUNDS.length}
                </span>
                <span className="text-emerald-400">Doğru Skor: {phScore}</span>
              </div>

              <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">
                    {PHISHING_DRILL_ROUNDS[phIdx].senderName}
                  </span>
                  <span className="font-mono text-amber-300">
                    Domain Yaşı: {PHISHING_DRILL_ROUNDS[phIdx].domainAge}
                  </span>
                </div>
                <p className="text-xs font-mono text-cyan-300">
                  Kimden: &lt;{PHISHING_DRILL_ROUNDS[phIdx].senderEmail}&gt;
                </p>
                <p className="text-sm font-semibold text-slate-100">
                  Konu: {PHISHING_DRILL_ROUNDS[phIdx].subject}
                </p>
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-slate-300 break-all">
                  Hedef URL: {PHISHING_DRILL_ROUNDS[phIdx].previewLink}
                </div>
              </div>

              {phFeedback ? (
                <div
                  className={`p-4 rounded-xl border text-xs flex items-center gap-2.5 ${
                    phFeedback.correct
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {phFeedback.correct ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 shrink-0" />
                  )}
                  <span>{phFeedback.text}</span>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handlePhishingChoice(false)}
                    className="py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-sm font-semibold text-emerald-200 cursor-pointer transition"
                  >
                    Güvenli / Resmi E-posta
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePhishingChoice(true)}
                    className="py-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-sm font-semibold text-rose-200 cursor-pointer transition"
                  >
                    Oltalama (Phishing) Tuzak!
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-6 space-y-4">
              <p className="text-2xl font-bold text-white">
                Skorun: {phScore} / {PHISHING_DRILL_ROUNDS.length}
              </p>
              <p className="text-xs text-slate-300">
                {phScore >= 4
                  ? 'Harika refleks! Oltalama tuzaklarını başarıyla ayıkladın.'
                  : 'XP ve rozet kazanmak için en az 4/5 yapmayı tekrar dene.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setPhIdx(0);
                  setPhScore(0);
                  setPhFinished(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
              >
                Tatbikata Yeniden Başla
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. GOOGLE DORK SPRINT */}
      {activeTab === 'dork' && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-6 space-y-4">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-emerald-400">
              Görev {dorkIdx + 1} / {DORK_DRILL_TASKS.length}
            </span>
            <span className="text-slate-400">Tamamlanan: {dorkSolvedCount}</span>
          </div>

          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <p className="text-sm font-semibold text-white">{DORK_DRILL_TASKS[dorkIdx].task}</p>
            <p className="text-xs text-slate-400">İpucu: {DORK_DRILL_TASKS[dorkIdx].hint}</p>
          </div>

          <form onSubmit={handleDorkCheck} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={dorkInput}
              onChange={(e) => setDorkInput(e.target.value)}
              placeholder="Google Dork sorgunu yaz..."
              className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm font-mono text-emerald-300 focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
            >
              Sorguyu Test Et
            </button>
          </form>

          {dorkFeedback && (
            <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/30 text-xs text-emerald-300">
              {dorkFeedback}
            </div>
          )}
        </div>
      )}

      {/* 3. CYBERDECODER ATÖLYESİ */}
      {activeTab === 'decoder' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-emerald-400" />
              Çok Amaçlı OSINT Dönüştürücü
            </h2>
            <textarea
              rows={3}
              value={toolText}
              onChange={(e) => setToolText(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-200"
            />
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setToolResult(encodeBase64Safe(toolText))}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                Base64 Kodla
              </button>
              <button
                type="button"
                onClick={() => setToolResult(decodeBase64Safe(toolText))}
                className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-xs text-emerald-200 cursor-pointer"
              >
                Base64 Çöz
              </button>
              <button
                type="button"
                onClick={() => setToolResult(encodeHexSafe(toolText))}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                Hex Kodla
              </button>
              <button
                type="button"
                onClick={() => setToolResult(decodeHexSafe(toolText))}
                className="px-2.5 py-1.5 rounded-lg bg-cyan-600/20 border border-cyan-500/40 text-xs text-cyan-200 cursor-pointer"
              >
                Hex Çöz
              </button>
              <button
                type="button"
                onClick={() => setToolResult(applyRot13(toolText))}
                className="px-2.5 py-1.5 rounded-lg bg-violet-600/20 border border-violet-500/40 text-xs text-violet-200 cursor-pointer"
              >
                ROT13 Çevir
              </button>
            </div>
            {toolResult && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-emerald-300 break-all">
                {toolResult}
              </div>
            )}

            <div className="pt-3 border-t border-slate-800 space-y-2">
              <p className="text-xs font-semibold text-slate-300">Unix Epoch Zaman Çevirici</p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={unixInput}
                  onChange={(e) => setUnixInput(e.target.value)}
                  className="w-44 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs font-mono text-slate-200"
                />
                <span className="text-xs text-cyan-300 font-mono">→ {unixDatePreview}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                3 Mini Çözme Görevi (+75 XP)
              </h2>
              <span className="text-xs font-mono text-emerald-400">
                {decSolved.length} / {DECODER_DRILL_PUZZLES.length}
              </span>
            </div>

            {DECODER_DRILL_PUZZLES.map((p) => {
              const solved = decSolved.includes(p.id);
              return (
                <div
                  key={p.id}
                  className={`p-3.5 rounded-xl border space-y-2 ${
                    solved
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : 'bg-slate-950 border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-200">{p.title}</span>
                    <span className="font-mono text-violet-300">{p.method}</span>
                  </div>
                  <p className="text-xs font-mono text-amber-300 bg-slate-900 p-2 rounded-lg break-all">
                    {p.cipherText}
                  </p>
                  {solved ? (
                    <p className="text-xs text-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Çözüldü: {p.answer}
                    </p>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={decAnswers[p.id] ?? ''}
                        onChange={(e) =>
                          setDecAnswers((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        placeholder="Çözülen metni gir..."
                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-200"
                      />
                      <button
                        type="button"
                        onClick={() => handleDecoderPuzzle(p.id, p.answer)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs text-white cursor-pointer"
                      >
                        Doğrula
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. CANLI PASİF KEŞİF (GERÇEK ÜCRETSİZ API'LER) */}
      {activeTab === 'recon' && (
        <div className="grid lg:grid-cols-2 gap-6">
          {/* Google DNS-over-HTTPS */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <Globe className="w-4 h-4 text-cyan-400" />
                Canlı Pasif DNS Sorgulayıcı (Google DoH)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Herhangi bir alan adının A, MX ve TXT (SPF) kayıtlarını ücretsiz Google DNS API
                üzerinden canlı çekin.
              </p>
            </div>
            <form onSubmit={(e) => void handleDnsLookup(e)} className="flex gap-2">
              <input
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                placeholder="örn: github.com"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200"
              />
              <button
                type="submit"
                disabled={dnsLoading}
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white cursor-pointer"
              >
                {dnsLoading ? 'Sorgulanıyor...' : 'Sorgula'}
              </button>
            </form>
            {dnsResults && (
              <div className="space-y-2.5 max-h-72 overflow-y-auto">
                {dnsResults.map((group) => (
                  <div
                    key={group.type}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1"
                  >
                    <p className="text-[11px] font-mono font-bold text-cyan-400">
                      {group.type} Kayıtları ({group.records.length})
                    </p>
                    {group.records.length === 0 ? (
                      <p className="text-[11px] text-slate-500">Kayıt bulunamadı.</p>
                    ) : (
                      group.records.map((r, i) => (
                        <p key={i} className="text-[11px] font-mono text-slate-300 break-all">
                          {r.data} <span className="text-slate-500">(TTL: {r.ttl})</span>
                        </p>
                      ))
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* GitHub Public API SOCMINT */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <UserSearch className="w-4 h-4 text-emerald-400" />
                Canlı GitHub Kullanıcı Keşfi (SOCMINT)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                GitHub Public API üzerinden açık profil bilgilerini, hesap açılış tarihini ve repo
                sayısını inceleyin.
              </p>
            </div>
            <form onSubmit={(e) => void handleGhLookup(e)} className="flex gap-2">
              <input
                type="text"
                value={ghInput}
                onChange={(e) => setGhInput(e.target.value)}
                placeholder="örn: torvalds"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-slate-200"
              />
              <button
                type="submit"
                disabled={ghLoading}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
              >
                {ghLoading ? 'Aranıyor...' : 'Profili Getir'}
              </button>
            </form>
            {ghError && <p className="text-xs text-rose-300">{ghError}</p>}
            {ghResult && (
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center gap-3">
                  <img
                    src={ghResult.avatar_url}
                    alt={ghResult.login}
                    className="w-12 h-12 rounded-full border border-emerald-500/40"
                  />
                  <div>
                    <p className="text-sm font-bold text-white">
                      {ghResult.name || ghResult.login}
                    </p>
                    <p className="text-xs font-mono text-emerald-400">@{ghResult.login}</p>
                  </div>
                </div>
                {ghResult.bio && <p className="text-xs text-slate-300">{ghResult.bio}</p>}
                <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono">
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Repo</span>
                    <span className="text-white font-bold">{ghResult.public_repos}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Takipçi</span>
                    <span className="text-white font-bold">{ghResult.followers}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                    <span className="text-slate-400 block text-[10px]">Kayıt Yılı</span>
                    <span className="text-emerald-300 font-bold">
                      {ghResult.created_at.slice(0, 4)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
