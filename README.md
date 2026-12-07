# OSINT Akademi — Dijital Dedektiflik & Vaka Laboratuvarı

**OSINT Akademi**, açık kaynak istihbarat (OSINT) tekniklerini gerçekçi ve güvenli senaryolar üzerinden öğreten, yapay zeka destekli dinamik bir eğitim platformudur. **GitHub Pages + Supabase** mimarisiyle ücretsiz yayınlanabilir.

## Özellikler

- **Hesap Girişi ve Veritabanı (Supabase Auth + PostgreSQL):** Kayıt olma, giriş yapma, ilerleme takibi, XP/Seviye/Rütbe sistemi, rozetler ve canlı Liderlik Tablosu.
- **5 İnteraktif OSINT Vakası:**
  1. **Geolocation (IMINT):** Etkileşimli sokak sahnesi işaretçileriyle konum tespiti.
  2. **SOCMINT:** Sahte profil (sockpuppet) tutarsızlık ve saat dilimi analizi.
  3. **EXIF & Chronolocation:** Meta veri incelemesi, OpenStreetMap haritası ve Open-Meteo arşiv hava durumu doğrulaması.
  4. **Google Dorking Lab:** Gerçek `site:`, `filetype:`, `inurl:` operatörlerini çalıştıran simüle edilmiş arama motoru.
  5. **Phishing & Header Analizi:** Typosquatting, SPF/DKIM ve yerleşik Base64 çözücü.
- **Gerçek Zamanlı EXIF Laboratuvarı:** Kendi yüklediğiniz fotoğraflardan tarayıcı içinde (`exifr`) meta veri + `SHA-256` hash + harita (Leaflet/Nominatim) + tarihi hava durumu (Open-Meteo) çıkarma ve veritabanına kaydetme (tam CRUD).
- **Sokrates Usulü AI OSINT Mentor:** Supabase Edge Function (`ai-mentor`) veya BYOK Gemini API ile cevabı vermeden ipucuyla yönlendiren yapay zeka eğitmeni.
- **Yerel Demo Modu:** Supabase `.env` tanımlanmadığında bile otomatik olarak yerel demo veritabanı (`localStorage`) ile tam çalışır.

## Yerel Çalıştırma

```bash
npm install
npm run dev
```

## Canlı Supabase Kurulumu (Ücretsiz)

1. [Supabase](https://supabase.com/) üzerinde ücretsiz bir proje oluşturun.
2. **SQL Editor** sekmesinde `supabase/schema.sql` dosyasının içeriğini yapıştırıp çalıştırın.
3. `.env.example` dosyasını `.env` olarak kopyalayıp `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` değerlerini girin.
4. *(Opsiyonel)* AI Mentor Edge Function için:
   ```bash
   supabase functions deploy ai-mentor
   supabase secrets set GEMINI_API_KEY=your_gemini_key
   ```

## GitHub Pages'e Yayınlama

Projede `.github/workflows/deploy.yml` dosyası hazırdır:
1. GitHub'da yeni bir repo açıp bu projeyi `main` dalına pushlayın.
2. Repo ayarlarından **Settings > Pages > Source** kısmını **GitHub Actions** yapın.
3. Canlı Supabase kullanıyorsanız **Settings > Secrets and variables > Actions** altına `VITE_SUPABASE_URL` ve `VITE_SUPABASE_ANON_KEY` ekleyin.
