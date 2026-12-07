import type { CaseItem } from '../types';
import { supabase } from './supabase';

const GEMINI_KEY_STORAGE = 'osint_academy_gemini_key';

export function getSavedGeminiKey(): string {
  return localStorage.getItem(GEMINI_KEY_STORAGE) ?? '';
}

export function saveGeminiKey(key: string): void {
  if (!key.trim()) {
    localStorage.removeItem(GEMINI_KEY_STORAGE);
  } else {
    localStorage.setItem(GEMINI_KEY_STORAGE, key.trim());
  }
}

function buildSocraticFallback(caseItem: CaseItem, question: string, cluesRevealed: number): string {
  const q = question.toLowerCase();
  const nextHint = caseItem.hints[Math.min(cluesRevealed, caseItem.hints.length - 1)];

  if (caseItem.category === 'geolocation') {
    if (q.includes('nerede') || q.includes('şehir') || q.includes('cevap')) {
      return 'Doğrudan konumu söylemem kural dışı ama seni yönlendireyim: Fotoğraftaki ulaşım hattı koduna, araç plakasının il koduna ve sahil şeridi yönüne bak. Bu üç veri seni tek bir ilçeye götürecektir.';
    }
    return `Harika bir gözlem noktası! Sokak sahnesindeki etkileşimli işaretçilere tıklamayı dene. Özellikle şu ayrıntıyı gözden kaçırma: ${nextHint}`;
  }

  if (caseItem.category === 'sockpuppet') {
    return 'Bir sosyal medya hesabını doğrularken biyografideki tarih iddiası ile sistemin "Katılma Tarihi"ni mutlaka kıyasla. Ayrıca gönderi saat dilimi (UTC) ile bahsedilen şehrin yerel saatini kontrol et.';
  }

  if (caseItem.category === 'exif') {
    return 'Chronolocation ve EXIF incelemesinde üç şeye odaklan: 1) GPS koordinatı iddia edilen şehirle uyuşuyor mu? 2) Çekim tarihi iddia edilen olayla aynı mevsimde mi? 3) "Software" alanında bir düzenleme aracı var mı?';
  }

  if (caseItem.category === 'dorking') {
    return 'Google Dork yazarken operatörler arasında boşluk bırakmamalısın (örneğin site:hedef.edu.tr ve filetype:pdf). Aradığın belge türünü ve anahtar kelimeyi birleştirerek sonuçları daralt.';
  }

  if (caseItem.category === 'aviation') {
    return 'ADS-B telemetri verisinde üç anomaliye bak: 1) Acil durum Squawk kodu (7700), 2) Ani irtifa kaybı, 3) Seyir hızının normalin altına düşmesi.';
  }

  if (caseItem.category === 'codeleak') {
    return 'Bir geliştirici hassas bilgiyi son commit\'te silmiş olsa bile Git tarihçesi değişmez! Önceki commit\'lerdeki yeşil (+) veya son commit\'teki kırmızı (-) diff satırlarına bak.';
  }

  if (caseItem.category === 'forensics') {
    return 'PNG dosyaları IEND işaretçisiyle biter; sonrasında gelen veriler gizlenmiş mesaj olabilir. Çıkarılan string\'lerdeki ROT13 etiketli veriyi alttaki ROT13/Hex çözücü ile açmayı dene.';
  }

  return `Oltalama analizinde alan adını harf harf oku (0 ile o farkı gibi), SPF/DKIM sonuçlarına bak ve URL içindeki Base64 kodlu parametreyi sağdaki araçla çözmeyi dene. İpucu: ${nextHint}`;
}

export async function askAiMentor(params: {
  caseItem: CaseItem;
  userQuestion: string;
  cluesRevealed: number;
}): Promise<{ reply: string; source: 'supabase-edge' | 'gemini-byok' | 'socratic-local' }> {
  const { caseItem, userQuestion, cluesRevealed } = params;

  if (supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('ai-mentor', {
        body: {
          caseTitle: caseItem.title,
          caseBrief: caseItem.briefing,
          userQuestion,
          cluesSummary: caseItem.mentorContext,
        },
      });
      if (!error && data?.reply) {
        return { reply: data.reply, source: 'supabase-edge' };
      }
    } catch {
      // Edge function yoksa alttaki seçeneklere düşer
    }
  }

  const localKey = getSavedGeminiKey();
  if (localKey) {
    try {
      const prompt = `Sen "OSINT Akademi" platformunda Sokrates usulü bir OSINT eğitmenisin.
Öğrenciye vakanın cevabını ASLA doğrudan söyleme; sadece dikkat etmesi gereken ipuçlarına yönlendir.
Yanıtın Türkçe, kısa (2-4 cümle) ve öğretici olsun.
Vaka: ${caseItem.title}
Özet: ${caseItem.briefing}
Bağlam: ${caseItem.mentorContext}
Öğrencinin sorusu: ${userQuestion}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(localKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.6, maxOutputTokens: 260 },
          }),
        },
      );
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return { reply: text, source: 'gemini-byok' };
      }
    } catch {
      // Hata durumunda yerel Sokrates yedeğine geç
    }
  }

  return {
    reply: buildSocraticFallback(caseItem, userQuestion, cluesRevealed),
    source: 'socratic-local',
  };
}
