import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  HelpCircle,
  Lightbulb,
  Save,
  Send,
  XCircle,
} from 'lucide-react';
import { AiMentorPanel } from '../components/AiMentorPanel';
import { CaseEvidenceViewer } from '../components/CaseEvidenceViewer';
import { useAuth } from '../context/AuthContext';
import { OSINT_CASES } from '../data/cases';
import { fetchSubmissions, submitCaseAnswer, updateSubmissionNotes } from '../lib/dataStore';
import type { SubmissionRecord, VerifyResult } from '../types';

export function CaseDetailPage() {
  const { caseId } = useParams();
  const { user, applyLocalProfileUpdate } = useAuth();
  const caseItem = OSINT_CASES.find((c) => c.id === caseId);

  const [answer, setAnswer] = useState('');
  const [hintsRevealed, setHintsRevealed] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SubmissionRecord[]>([]);
  const [notes, setNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);

  useEffect(() => {
    if (!user || !caseItem) return;
    void fetchSubmissions(user.id).then((all) => {
      const mine = all.filter((s) => s.case_id === caseItem.id);
      setHistory(mine);
      const latestWithNote = mine.find((s) => s.notes);
      if (latestWithNote?.notes) setNotes(latestWithNote.notes);
    });
  }, [user, caseItem]);

  if (!caseItem || !user) {
    return (
      <div className="p-8 rounded-2xl border border-slate-800 bg-slate-900/70 text-center space-y-3">
        <p className="text-slate-300">Aradığınız vaka bulunamadı.</p>
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-emerald-400">
          <ArrowLeft className="w-4 h-4" />
          Vakalara Dön
        </Link>
      </div>
    );
  }

  const alreadySolved = history.some((h) => h.is_correct);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim()) return;
    setSubmitting(true);
    setError(null);

    try {
      const res = await submitCaseAnswer({
        user,
        caseId: caseItem.id,
        answer,
        hintsUsed: hintsRevealed,
      });
      setResult(res);
      applyLocalProfileUpdate({
        xp: res.total_xp,
        level: res.level,
        rank_title: res.rank_title,
        badges: res.badges,
      });
      const updatedHistory = await fetchSubmissions(user.id);
      setHistory(updatedHistory.filter((s) => s.case_id === caseItem.id));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveNotes = async () => {
    if (history.length === 0) return;
    await updateSubmissionNotes(history[0].id, notes);
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 2000);
  };

  const handleDownloadReport = () => {
    const md = [
      `# OSINT Vaka Raporu: ${caseItem.title}`,
      `- **Analist:** ${user.username} (${user.rank_title})`,
      `- **Kategori:** ${caseItem.categoryLabel}`,
      `- **Zorluk:** ${caseItem.difficulty}`,
      `- **Durum:** ${alreadySolved ? 'Çözüldü' : 'İnceleniyor'}`,
      `- **Tarih:** ${new Date().toLocaleString('tr-TR')}`,
      '',
      '## Vaka Özeti',
      caseItem.briefing,
      '',
      '## Analist Notları',
      notes || '(Henüz not eklenmedi)',
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${caseItem.id}-rapor.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-300 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Tüm Vakalara Dön
        </Link>
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <span className="px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-300">
            {caseItem.categoryLabel}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300">
            +{caseItem.xpReward} XP
          </span>
          <button
            type="button"
            onClick={handleDownloadReport}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            Rapor İndir (.md)
          </button>
          {alreadySolved && (
            <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Çözüldü
            </span>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-2.5">
            <h1 className="text-xl font-bold text-white">
              Vaka #{String(caseItem.number).padStart(2, '0')}: {caseItem.title}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">{caseItem.briefing}</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5">
            <CaseEvidenceViewer caseItem={caseItem} />
          </div>

          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3"
          >
            <label className="block text-sm font-semibold text-slate-100">
              {caseItem.question}
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder={caseItem.placeholder}
                className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={submitting || !answer.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-sm font-semibold text-white transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Kontrol Ediliyor...' : 'Bulguları Gönder'}
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {error}
              </div>
            )}

            {result && (
              <div
                className={`p-4 rounded-xl border text-xs space-y-1.5 ${
                  result.correct
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold text-sm">
                  {result.correct ? (
                    <>
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      <span>
                        Tebrikler!{' '}
                        {result.xp_earned > 0
                          ? `+${result.xp_earned} XP kazandın!`
                          : '(Bu vakayı daha önce çözdüğün için ek XP eklenmedi.)'}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="w-5 h-5 text-rose-400" />
                      <span>Henüz eşleşmedi. İpuçlarını tekrar incele veya AI Mentora danış.</span>
                    </>
                  )}
                </div>
                {result.explanation && <p className="leading-relaxed">{result.explanation}</p>}
              </div>
            )}
          </form>

          {history.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-200">Kişisel Vaka Notların</h3>
                <button
                  type="button"
                  onClick={() => void handleSaveNotes()}
                  className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-slate-700 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {notesSaved ? 'Kaydedildi!' : 'Notu Kaydet'}
                </button>
              </div>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Bu vakadan öğrendiğin OSINT tekniklerini buraya not edebilirsin..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>
          )}
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                Vaka İpuçları
              </h3>
              <span className="text-[11px] text-slate-400">Her ipucu -15 XP</span>
            </div>

            <div className="space-y-2">
              {caseItem.hints.slice(0, hintsRevealed).map((hint, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-100"
                >
                  <strong className="text-amber-300">İpucu {idx + 1}:</strong> {hint}
                </div>
              ))}
            </div>

            {hintsRevealed < caseItem.hints.length ? (
              <button
                type="button"
                onClick={() => setHintsRevealed((n) => n + 1)}
                className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-amber-300 border border-slate-700 transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                Sonraki İpucunu Aç ({hintsRevealed}/{caseItem.hints.length})
              </button>
            ) : (
              <p className="text-[11px] text-slate-500 text-center">Tüm ipuçları açıldı.</p>
            )}
          </div>

          <AiMentorPanel caseItem={caseItem} cluesRevealed={hintsRevealed} />

          {history.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Deneme Geçmişin ({history.length})
              </h3>
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-950 border border-slate-800"
                  >
                    <span className="font-mono text-slate-300 truncate max-w-[150px]">
                      {h.submitted_answer}
                    </span>
                    <span className={h.is_correct ? 'text-emerald-400' : 'text-rose-400'}>
                      {h.is_correct ? 'Doğru' : 'Yanlış'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
