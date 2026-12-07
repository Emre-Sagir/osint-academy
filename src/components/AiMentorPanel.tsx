import { useState } from 'react';
import { Bot, Send, Sparkles } from 'lucide-react';
import { askAiMentor } from '../lib/mentor';
import type { CaseItem, MentorMessage } from '../types';

interface AiMentorPanelProps {
  caseItem: CaseItem;
  cluesRevealed: number;
}

const QUICK_PROMPTS = [
  'Nereden başlamalıyım?',
  'Hangi tutarsızlıklara bakmalıyım?',
  'Bu vakada hangi OSINT tekniği kullanılıyor?',
];

export function AiMentorPanel({ caseItem, cluesRevealed }: AiMentorPanelProps) {
  const [messages, setMessages] = useState<MentorMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Merhaba Dedektif! Ben Sokrates usulü AI OSINT Mentorun. "${caseItem.title}" vakasında cevabı doğrudan vermeden seni doğru ipuçlarına yönlendireceğim. Takıldığın noktayı sorabilirsin.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sourceTag, setSourceTag] = useState<string>('');

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || loading) return;

    const userMsg: MentorMessage = { id: crypto.randomUUID(), role: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);

    try {
      const res = await askAiMentor({
        caseItem,
        userQuestion: query,
        cluesRevealed,
      });
      setSourceTag(
        res.source === 'supabase-edge'
          ? 'Supabase Edge AI'
          : res.source === 'gemini-byok'
            ? 'Gemini API'
            : 'Sokrates Yerel Mentor',
      );
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: 'assistant', text: res.reply },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">AI OSINT Mentor</h3>
            <p className="text-xs text-slate-400">Sokrates Usulü Rehberlik</p>
          </div>
        </div>
        {sourceTag && (
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-800 text-emerald-300 border border-slate-700 flex items-center gap-1">
            <Sparkles className="w-3 h-3" />
            {sourceTag}
          </span>
        )}
      </div>

      <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`text-xs leading-relaxed p-3 rounded-xl ${
              m.role === 'user'
                ? 'bg-emerald-600/20 border border-emerald-500/30 text-emerald-100 ml-6'
                : 'bg-slate-800/80 border border-slate-700/70 text-slate-200 mr-4'
            }`}
          >
            {m.text}
          </div>
        ))}
        {loading && (
          <div className="text-xs text-slate-400 italic px-2">Mentor ipuçlarını inceliyor...</div>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void handleSend(prompt)}
            disabled={loading}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Mentora soru sor..."
          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white transition cursor-pointer"
          aria-label="Gönder"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
