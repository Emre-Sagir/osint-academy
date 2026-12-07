import { OSINT_CASES } from '../data/cases';
import type { ExifLabRecord, SubmissionRecord, UserProfile, VerifyResult } from '../types';
import { normalizeAnswer } from './osintTools';
import { isSupabaseConfigured, supabase } from './supabase';

const DEMO_USER_KEY = 'osint_demo_user';
const DEMO_SUBMISSIONS_KEY = 'osint_demo_submissions';
const DEMO_EXIF_LOGS_KEY = 'osint_demo_exif_logs';

const DEMO_SECRETS: Record<
  string,
  { xp: number; badge: string; answers: string[]; explanation: string }
> = {
  'case-01-geolocation': {
    xp: 100,
    badge: 'Sokak Gözlemcisi',
    answers: ['kadıköy', 'kadikoy', 'kadıköy istanbul', 'kadikoy istanbul', 'istanbul kadıköy'],
    explanation:
      'Doğru! Tramvay hattı kodu (T3 Moda), 34 plakalar, sahaf tabelası ve güneybatı deniz yönü gölgesi konumun Kadıköy, İstanbul olduğunu kanıtlıyor.',
  },
  'case-02-sockpuppet': {
    xp: 150,
    badge: 'Sahte Profil Avcısı',
    answers: ['3', '2026', 'stok', 'tutarsız', 'sahte', 'kasım 2026', 'utc+03:00', '3 tutarsızlık'],
    explanation:
      'Doğru! Bio\'da 2015\'ten beri aktif olduğu iddia edilse de hesap açılış tarihi Kasım 2026, Londra gönderisinin saat dilimi UTC+03:00 ve profil fotoğrafı stok görsel.',
  },
  'case-03-exif': {
    xp: 200,
    badge: 'Meta Veri Dedektifi',
    answers: ['istanbul', 'photoshop', 'istanbul / photoshop', '41.0082, 28.9784', 'manipüle'],
    explanation:
      'Doğru! Haberde İzmir fırtınası denmesine rağmen EXIF GPS verisi İstanbul (41.0082, 28.9784) koordinatlarını, tarih 15 Temmuz yaz gününü ve yazılım alanı Adobe Photoshop düzenlemesini gösteriyor.',
  },
  'case-04-dorking': {
    xp: 250,
    badge: 'Google Dork Ustası',
    answers: ['osint{dork_ustasi_2026}', '2026_butce_taslagi.pdf'],
    explanation:
      'Doğru! site:ornektech.edu.tr ve filetype:pdf operatörlerini birleştirerek herkese açık dizinde unutulan gizli bütçe taslağındaki bayrağı tespit ettin.',
  },
  'case-05-phishing': {
    xp: 300,
    badge: 'Oltalama Kalkanı',
    answers: [
      'g00gle-guvenlik-tr.com',
      'http://evil-login-portal.example/steal',
      'evil-login-portal.example',
      'typosquatting',
    ],
    explanation:
      'Doğru! Alan adında "o" harfleri yerine "0" kullanılan typosquatting (g00gle-guvenlik-tr.com) var, SPF/DKIM başarısız ve Base64 parametresi kullanıcıyı evil-login-portal.example adresine yönlendiriyor.',
  },
  'case-06-aviation': {
    xp: 220,
    badge: 'Hava Sahası İzleyicisi',
    answers: ['mng704', 'mng 704', '7700'],
    explanation:
      'Doğru! MNG704 çağrı kodlu kargo uçağı Squawk 7700 (genel acil durum) kodu yayınlıyor ve hızla LTFJ yönüne alçalıyor.',
  },
  'case-07-codeleak': {
    xp: 280,
    badge: 'Sızıntı Avcısı',
    answers: ['osint{git_gecmisi_unutmaz}', '7b91e2a'],
    explanation:
      'Doğru! Geliştirici son commit\'te token\'ı silmiş olsa da 7b91e2a ve a94f11c diff geçmişinde OSINT{GIT_GECMISI_UNUTMAZ} açıkça duruyordu.',
  },
  'case-08-forensics': {
    xp: 320,
    badge: 'Adli İnceleme Uzmanı',
    answers: ['osint{hex_katman_2026}'],
    explanation:
      'Doğru! PNG dosyasının IEND sonu arkasına eklenen ROT13 verisi BFVAG{URK_XNGZNA_2026} çözüldüğünde OSINT{HEX_KATMAN_2026} ortaya çıkıyor.',
  },
  'drill-phishing': {
    xp: 75,
    badge: 'Hızlı Refleks',
    answers: ['completed'],
    explanation: 'Oltalama hız tatbikatı başarıyla tamamlandı!',
  },
  'drill-dork': {
    xp: 75,
    badge: 'Sorgu Nişancısı',
    answers: ['completed'],
    explanation: 'Google Dork tatbikatı başarıyla tamamlandı!',
  },
  'drill-decoder': {
    xp: 75,
    badge: 'Şifre Çözücü',
    answers: ['completed'],
    explanation: 'CyberDecoder şifre çözme tatbikatı başarıyla tamamlandı!',
  },
};

const SEED_LEADERBOARD: UserProfile[] = [
  {
    id: 'bot-1',
    username: 'ayse_intel',
    full_name: 'Ayşe Demir',
    xp: 1250,
    level: 9,
    rank_title: 'Baş İstihbarat Analisti',
    badges: [
      'Sokak Gözlemcisi',
      'Sahte Profil Avcısı',
      'Meta Veri Dedektifi',
      'Google Dork Ustası',
      'Sızıntı Avcısı',
    ],
  },
  {
    id: 'bot-2',
    username: 'kerem_osint',
    full_name: 'Kerem Yılmaz',
    xp: 720,
    level: 5,
    rank_title: 'Kıdemli OSINT Uzmanı',
    badges: ['Sokak Gözlemcisi', 'Sahte Profil Avcısı', 'Meta Veri Dedektifi', 'Hava Sahası İzleyicisi'],
  },
  {
    id: 'bot-3',
    username: 'zeynep_cyber',
    full_name: 'Zeynep Kaya',
    xp: 410,
    level: 3,
    rank_title: 'Saha Araştırmacısı',
    badges: ['Sokak Gözlemcisi', 'Sahte Profil Avcısı', 'Hızlı Refleks'],
  },
];

export function computeRankTitle(xp: number): string {
  if (xp >= 1200) return 'Efsanevi İstihbarat Direktörü';
  if (xp >= 900) return 'Baş İstihbarat Analisti';
  if (xp >= 600) return 'Kıdemli OSINT Uzmanı';
  if (xp >= 350) return 'Saha Araştırmacısı';
  if (xp >= 150) return 'Dijital İz Sürücü';
  return 'Çaylak Gözlemci';
}

export function getDemoUser(): UserProfile | null {
  const raw = localStorage.getItem(DEMO_USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function saveDemoUser(user: UserProfile | null): void {
  if (!user) {
    localStorage.removeItem(DEMO_USER_KEY);
  } else {
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(user));
  }
}

export async function fetchSubmissions(userId: string): Promise<SubmissionRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('case_submissions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error && data) return data as SubmissionRecord[];
  }

  const raw = localStorage.getItem(DEMO_SUBMISSIONS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as SubmissionRecord[];
  } catch {
    return [];
  }
}

export async function submitCaseAnswer(params: {
  user: UserProfile;
  caseId: string;
  answer: string;
  hintsUsed: number;
}): Promise<VerifyResult> {
  const { user, caseId, answer, hintsUsed } = params;

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('verify_case_answer', {
      p_case_id: caseId,
      p_answer: answer,
      p_hints_used: hintsUsed,
    });
    if (error) throw new Error(error.message);
    return data as VerifyResult;
  }

  const secret = DEMO_SECRETS[caseId];
  if (!secret) throw new Error('Vaka bulunamadı.');

  const normalized = normalizeAnswer(answer);
  const isCorrect = secret.answers.some((a) => normalizeAnswer(a) === normalized);
  const existing = await fetchSubmissions(user.id);
  const alreadySolved = existing.some((s) => s.case_id === caseId && s.is_correct);

  const xpEarned =
    isCorrect && !alreadySolved ? Math.max(25, secret.xp - hintsUsed * 15) : 0;

  const newSub: SubmissionRecord = {
    id: crypto.randomUUID(),
    case_id: caseId,
    submitted_answer: answer,
    is_correct: isCorrect,
    hints_used: hintsUsed,
    xp_earned: xpEarned,
    notes: '',
    created_at: new Date().toISOString(),
  };

  localStorage.setItem(DEMO_SUBMISSIONS_KEY, JSON.stringify([newSub, ...existing]));

  const newXp = user.xp + xpEarned;
  const newLevel = Math.floor(newXp / 150) + 1;
  const newRank = computeRankTitle(newXp);
  const newBadges =
    isCorrect && !user.badges.includes(secret.badge)
      ? [...user.badges, secret.badge]
      : user.badges;

  const updatedUser: UserProfile = {
    ...user,
    xp: newXp,
    level: newLevel,
    rank_title: newRank,
    badges: newBadges,
  };
  saveDemoUser(updatedUser);

  return {
    correct: isCorrect,
    already_solved: alreadySolved,
    xp_earned: xpEarned,
    explanation: isCorrect ? secret.explanation : null,
    total_xp: newXp,
    level: newLevel,
    rank_title: newRank,
    badges: newBadges,
  };
}

export async function updateSubmissionNotes(submissionId: string, notes: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('case_submissions').update({ notes }).eq('id', submissionId);
    return;
  }
  const raw = localStorage.getItem(DEMO_SUBMISSIONS_KEY);
  if (!raw) return;
  const list = JSON.parse(raw) as SubmissionRecord[];
  const updated = list.map((item) => (item.id === submissionId ? { ...item, notes } : item));
  localStorage.setItem(DEMO_SUBMISSIONS_KEY, JSON.stringify(updated));
}

export async function fetchLeaderboard(currentUser: UserProfile | null): Promise<UserProfile[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, username, full_name, xp, level, rank_title, badges')
      .order('xp', { ascending: false })
      .limit(20);
    if (!error && data) return data as UserProfile[];
  }

  const combined = [...SEED_LEADERBOARD];
  if (currentUser && !combined.some((u) => u.id === currentUser.id)) {
    combined.push(currentUser);
  }
  return combined.sort((a, b) => b.xp - a.xp);
}

export async function fetchExifLogs(userId: string): Promise<ExifLabRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('exif_lab_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    if (!error && data) return data as ExifLabRecord[];
  }

  const raw = localStorage.getItem(DEMO_EXIF_LOGS_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as ExifLabRecord[];
  } catch {
    return [];
  }
}

export async function createExifLog(
  userId: string,
  payload: Omit<ExifLabRecord, 'id' | 'created_at'>,
): Promise<ExifLabRecord> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('exif_lab_logs')
      .insert({ ...payload, user_id: userId })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as ExifLabRecord;
  }

  const newRecord: ExifLabRecord = {
    ...payload,
    id: crypto.randomUUID(),
    created_at: new Date().toISOString(),
  };
  const current = await fetchExifLogs(userId);
  localStorage.setItem(DEMO_EXIF_LOGS_KEY, JSON.stringify([newRecord, ...current]));
  return newRecord;
}

export async function updateExifLogNotes(id: string, analystNotes: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('exif_lab_logs').update({ analyst_notes: analystNotes }).eq('id', id);
    return;
  }
  const raw = localStorage.getItem(DEMO_EXIF_LOGS_KEY);
  if (!raw) return;
  const list = JSON.parse(raw) as ExifLabRecord[];
  localStorage.setItem(
    DEMO_EXIF_LOGS_KEY,
    JSON.stringify(list.map((r) => (r.id === id ? { ...r, analyst_notes: analystNotes } : r))),
  );
}

export async function deleteExifLog(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.from('exif_lab_logs').delete().eq('id', id);
    return;
  }
  const raw = localStorage.getItem(DEMO_EXIF_LOGS_KEY);
  if (!raw) return;
  const list = JSON.parse(raw) as ExifLabRecord[];
  localStorage.setItem(DEMO_EXIF_LOGS_KEY, JSON.stringify(list.filter((r) => r.id !== id)));
}

export function getTotalAvailableXp(): number {
  // 8 vaka + 3 tatbikat (+75 XP her biri)
  return OSINT_CASES.reduce((sum, c) => sum + c.xpReward, 0) + 225;
}
