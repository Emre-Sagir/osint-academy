// Supabase Edge Function: Sokrates Usulü AI OSINT Mentor
// Deploy: supabase functions deploy ai-mentor
// Secret: supabase secrets set GEMINI_API_KEY=your_key_here

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const { caseTitle, caseBrief, userQuestion, cluesSummary } = await req.json();
    const apiKey = Deno.env.get('GEMINI_API_KEY');

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'GEMINI_API_KEY tanımlanmamış.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const systemPrompt = `Sen "OSINT Akademi" platformunda görev yapan Sokrates usulü bir dijital istihbarat (OSINT) eğitmenisin.
Görevin: Öğrenciye vakanın cevabını ASLA doğrudan söylemeden, dikkat etmesi gereken görsel/teknik ipuçlarına yönlendirici sorular sormak ve açık kaynak istihbarat metodolojisini öğretmektir.
Yanıtların Türkçe, kısa (en fazla 3-4 cümle), motive edici ve eğitici olsun.

Aktif Vaka: ${caseTitle}
Vaka Özeti: ${caseBrief}
Mevcut İpuçları Bağlamı: ${cluesSummary}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\nÖğrencinin sorusu: ${userQuestion}` }],
            },
          ],
          generationConfig: {
            temperature: 0.6,
            maxOutputTokens: 280,
          },
        }),
      },
    );

    const data = await response.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ??
      'İpuçlarını adım adım incele: tarih, konum ve tutarsızlık sinyallerini karşılaştır.';

    return new Response(JSON.stringify({ reply }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
