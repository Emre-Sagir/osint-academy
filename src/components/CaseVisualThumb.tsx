import type { CaseCategory } from '../types';

export function CaseVisualThumb({ category }: { category: CaseCategory }) {
  switch (category) {
    case 'geolocation':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-24 rounded-xl bg-slate-950 border border-slate-800/80">
          <defs>
            <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#064e3b" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
          </defs>
          <rect width="280" height="96" fill="url(#g1)" />
          <path d="M0 64 Q70 40 140 58 T280 48" stroke="#10b981" strokeWidth="1.5" fill="none" opacity="0.5" />
          <path d="M0 78 Q90 60 180 74 T280 65" stroke="#38bdf8" strokeWidth="1" fill="none" opacity="0.35" />
          <circle cx="140" cy="46" r="22" stroke="#10b981" strokeDasharray="3 3" fill="none" opacity="0.5" />
          <circle cx="140" cy="46" r="6" fill="#10b981" />
          <text x="14" y="22" fill="#6ee7b7" fontSize="9" fontFamily="monospace">
            IMINT // 40.98°N 29.02°E
          </text>
        </svg>
      );
    case 'sockpuppet':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-24 rounded-xl bg-slate-950 border border-slate-800/80">
          <rect width="280" height="96" fill="#090d1a" />
          <circle cx="52" cy="48" r="20" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.5" />
          <circle cx="52" cy="43" r="7" fill="#38bdf8" opacity="0.7" />
          <path d="M38 61 C42 53, 62 53, 66 61" fill="#38bdf8" opacity="0.5" />
          <rect x="86" y="28" width="120" height="9" rx="4" fill="#334155" />
          <rect x="86" y="44" width="165" height="7" rx="3" fill="#1e293b" />
          <rect x="86" y="58" width="90" height="12" rx="6" fill="#f43f5e" opacity="0.25" stroke="#f43f5e" />
          <text x="95" y="67" fill="#fda4af" fontSize="8" fontFamily="monospace">
            BOT PATERNS // 3 UYARI
          </text>
        </svg>
      );
    case 'exif':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-24 rounded-xl bg-slate-950 border border-slate-800/80">
          <rect width="280" height="96" fill="#0b1220" />
          <rect x="18" y="18" width="76" height="60" rx="6" fill="#1e293b" stroke="#f59e0b" strokeOpacity="0.6" />
          <circle cx="56" cy="48" r="14" stroke="#fbbf24" strokeWidth="2" fill="none" />
          <circle cx="56" cy="48" r="5" fill="#fbbf24" />
          <text x="110" y="32" fill="#fcd34d" fontSize="9" fontFamily="monospace">
            EXIF_GPS: 41.0082, 28.9784
          </text>
          <text x="110" y="49" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            SOFTWARE: Photoshop 25.0
          </text>
          <text x="110" y="66" fill="#38bdf8" fontSize="8" fontFamily="monospace">
            OPEN-METEO: CHRONOLOCATION
          </text>
        </svg>
      );
    case 'dorking':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-24 rounded-xl bg-slate-950 border border-slate-800/80">
          <rect width="280" height="96" fill="#07111c" />
          <rect x="18" y="20" width="244" height="24" rx="6" fill="#0f172a" stroke="#10b981" strokeOpacity="0.5" />
          <text x="28" y="35" fill="#34d399" fontSize="9" fontFamily="monospace">
            site:ornektech.edu.tr filetype:pdf
          </text>
          <rect x="18" y="52" width="160" height="8" rx="3" fill="#1e293b" />
          <rect x="18" y="66" width="210" height="8" rx="3" fill="#10b981" opacity="0.25" />
        </svg>
      );
    case 'phishing':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-24 rounded-xl bg-slate-950 border border-slate-800/80">
          <rect width="280" height="96" fill="#130b16" />
          <rect x="20" y="20" width="240" height="56" rx="8" fill="#1e1b2e" stroke="#f43f5e" strokeOpacity="0.5" />
          <path d="M24 24 L140 54 L256 24" stroke="#fb7185" strokeWidth="1.5" fill="none" />
          <text x="32" y="68" fill="#fda4af" fontSize="9" fontFamily="monospace">
            SPF: FAIL · DKIM: FAIL · TYPOSQUAT
          </text>
        </svg>
      );
    case 'aviation':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-24 rounded-xl bg-slate-950 border border-slate-800/80">
          <rect width="280" height="96" fill="#06141b" />
          <circle cx="140" cy="48" r="38" stroke="#06b6d4" strokeOpacity="0.25" fill="none" />
          <circle cx="140" cy="48" r="22" stroke="#06b6d4" strokeOpacity="0.4" fill="none" />
          <line x1="140" y1="48" x2="178" y2="26" stroke="#22d3ee" strokeWidth="2" />
          <circle cx="164" cy="34" r="4" fill="#f43f5e" />
          <text x="14" y="20" fill="#67e8f9" fontSize="9" fontFamily="monospace">
            ADS-B // SQUAWK 7700
          </text>
        </svg>
      );
    case 'codeleak':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-24 rounded-xl bg-slate-950 border border-slate-800/80">
          <rect width="280" height="96" fill="#09101a" />
          <text x="18" y="26" fill="#94a3b8" fontSize="9" fontFamily="monospace">
            commit 7b91e2a · .env.dev
          </text>
          <rect x="16" y="34" width="248" height="16" rx="3" fill="#f43f5e" opacity="0.2" />
          <text x="22" y="45" fill="#fda4af" fontSize="8.5" fontFamily="monospace">
            - SECRET_STAGING_TOKEN=OSINT&#123;...&#125;
          </text>
          <rect x="16" y="56" width="248" height="16" rx="3" fill="#10b981" opacity="0.15" />
          <text x="22" y="67" fill="#6ee7b7" fontSize="8.5" fontFamily="monospace">
            + SECRET_STAGING_TOKEN=PLACEHOLDER
          </text>
        </svg>
      );
    case 'forensics':
      return (
        <svg viewBox="0 0 280 96" className="w-full h-24 rounded-xl bg-slate-950 border border-slate-800/80">
          <rect width="280" height="96" fill="#0d0f1a" />
          <text x="16" y="25" fill="#a78bfa" fontSize="9" fontFamily="monospace">
            0000: 89 50 4E 47 0D 0A 1A 0A .PNG....
          </text>
          <text x="16" y="43" fill="#64748b" fontSize="9" fontFamily="monospace">
            1A80: 49 45 4E 44 AE 42 60 82 IEND.B`.
          </text>
          <text x="16" y="61" fill="#34d399" fontSize="9" fontFamily="monospace">
            1A90: ROT13 -&gt; BFVAG&#123;...&#125;
          </text>
          <text x="16" y="79" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            HEX / STEGO / MAGIC BYTES
          </text>
        </svg>
      );
  }
}
