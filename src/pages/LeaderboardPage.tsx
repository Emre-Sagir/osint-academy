import { useEffect, useState } from 'react';
import { Award, Crown, Medal, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchLeaderboard } from '../lib/dataStore';
import type { UserProfile } from '../types';

export function LeaderboardPage() {
  const { user } = useAuth();
  const [leaders, setLeaders] = useState<UserProfile[]>([]);

  useEffect(() => {
    void fetchLeaderboard(user).then(setLeaders);
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            Akademi Liderlik Tablosu
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Vakaları en az ipucuyla çözerek daha yüksek XP kazan ve rütbe atla.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3 px-4">Sıra</th>
                <th className="py-3 px-4">Dedektif</th>
                <th className="py-3 px-4">Rütbe</th>
                <th className="py-3 px-4">Rozetler</th>
                <th className="py-3 px-4 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {leaders.map((person, index) => {
                const isMe = user && person.id === user.id;
                return (
                  <tr
                    key={person.id}
                    className={isMe ? 'bg-emerald-500/10' : 'hover:bg-slate-800/40'}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold">
                      {index === 0 ? (
                        <Crown className="w-5 h-5 text-amber-400" />
                      ) : (
                        <span className="text-slate-400">#{index + 1}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-100 flex items-center gap-2">
                        {person.username}
                        {isMe && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                            Sen
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400">Seviye {person.level}</p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-300">{person.rank_title}</td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1">
                        {person.badges.length > 0 ? (
                          person.badges.map((b) => (
                            <span
                              key={b}
                              className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-300 border border-amber-500/30"
                            >
                              <Medal className="w-3 h-3" />
                              {b}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-slate-500">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                      {person.xp} XP
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rütbe Basamakları */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
          <Award className="w-4 h-4 text-emerald-400" />
          Akademi Rütbe Sistemi
        </h2>
        <div className="grid sm:grid-cols-5 gap-2.5 text-xs">
          {[
            { rank: 'Çaylak Gözlemci', xp: '0+ XP' },
            { rank: 'Dijital İz Sürücü', xp: '150+ XP' },
            { rank: 'Saha Araştırmacısı', xp: '350+ XP' },
            { rank: 'Kıdemli OSINT Uzmanı', xp: '600+ XP' },
            { rank: 'Baş İstihbarat Analisti', xp: '900+ XP' },
          ].map((item) => (
            <div
              key={item.rank}
              className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1"
            >
              <p className="font-semibold text-slate-200">{item.rank}</p>
              <p className="font-mono text-emerald-400">{item.xp}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
