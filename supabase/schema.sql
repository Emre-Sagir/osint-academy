-- OSINT Akademi - Supabase PostgreSQL Şeması
-- Bu dosyayı Supabase Dashboard > SQL Editor kısmında çalıştırın.

create extension if not exists pgcrypto;

-- 1. Kullanıcı Profilleri (XP, Seviye, Rozetler, Liderlik Tablosu)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  full_name text,
  xp integer not null default 0,
  level integer not null default 1,
  rank_title text not null default 'Çaylak Gözlemci',
  badges text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Vaka Cevapları (Gizli Tablo - İstemci doğrudan SELECT yapamaz!)
create table if not exists public.case_secrets (
  case_id text primary key,
  xp_reward integer not null default 100,
  accepted_answers text[] not null,
  badge_reward text,
  explanation text not null
);

-- 3. Vaka Çözüm Geçmişi
create table if not exists public.case_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  case_id text not null,
  submitted_answer text not null,
  is_correct boolean not null default false,
  hints_used integer not null default 0,
  xp_earned integer not null default 0,
  notes text default '',
  created_at timestamptz not null default now()
);

-- 4. EXIF & Chronolocation Laboratuvarı Kayıtları (CRUD)
create table if not exists public.exif_lab_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  file_name text not null,
  file_hash text not null,
  latitude double precision,
  longitude double precision,
  location_name text,
  weather_summary text,
  exif_json jsonb default '{}'::jsonb,
  analyst_notes text default '',
  created_at timestamptz not null default now()
);

-- RLS (Row Level Security) Aktifleştirme
alter table public.profiles enable row level security;
alter table public.case_secrets enable row level security;
alter table public.case_submissions enable row level security;
alter table public.exif_lab_logs enable row level security;

-- Profiller: Herkes liderlik tablosu için okuyabilir, kullanıcı sadece kendi profilini günceller
create policy "Profiller herkesçe okunabilir"
  on public.profiles for select using (true);

create policy "Kullanıcı kendi profilini güncelleyebilir"
  on public.profiles for update using (auth.uid() = id);

-- case_secrets için bilerek hiçbir SELECT politikası tanımlamıyoruz (F12 hilesini önler).

-- Vaka gönderimleri: Kullanıcı sadece kendi gönderimlerini görür ve ekler
create policy "Kullanıcı kendi gönderimlerini okuyabilir"
  on public.case_submissions for select using (auth.uid() = user_id);

create policy "Kullanıcı kendi gönderimini ekleyebilir"
  on public.case_submissions for insert with check (auth.uid() = user_id);

create policy "Kullanıcı kendi vaka notunu güncelleyebilir"
  on public.case_submissions for update using (auth.uid() = user_id);

-- EXIF Laboratuvarı kayıtları: Tam CRUD (sadece kendi kayıtları)
create policy "Kullanıcı kendi EXIF kayıtlarını okuyabilir"
  on public.exif_lab_logs for select using (auth.uid() = user_id);

create policy "Kullanıcı EXIF kaydı ekleyebilir"
  on public.exif_lab_logs for insert with check (auth.uid() = user_id);

create policy "Kullanıcı kendi EXIF kaydını güncelleyebilir"
  on public.exif_lab_logs for update using (auth.uid() = user_id);

create policy "Kullanıcı kendi EXIF kaydını silebilir"
  on public.exif_lab_logs for delete using (auth.uid() = user_id);

-- Yeni kullanıcı kayıt olduğunda otomatik profil oluşturma tetikleyicisi
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base_name text;
begin
  base_name := coalesce(
    new.raw_user_meta_data->>'username',
    split_part(new.email, '@', 1),
    'dedektif'
  );
  insert into public.profiles (id, username, full_name)
  values (
    new.id,
    base_name || '_' || substr(new.id::text, 1, 4),
    coalesce(new.raw_user_meta_data->>'full_name', base_name)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Rütbe hesaplama yardımcısı
create or replace function public.compute_rank(p_xp integer)
returns text
language sql
immutable
as $$
  select case
    when p_xp >= 900 then 'Baş İstihbarat Analisti'
    when p_xp >= 600 then 'Kıdemli OSINT Uzmanı'
    when p_xp >= 350 then 'Saha Araştırmacısı'
    when p_xp >= 150 then 'Dijital İz Sürücü'
    else 'Çaylak Gözlemci'
  end;
$$;

-- Sunucu tarafında güvenli vaka cevabı doğrulama fonksiyonu (RPC)
create or replace function public.verify_case_answer(
  p_case_id text,
  p_answer text,
  p_hints_used integer default 0
)
returns jsonb
language plpgsql
security definer set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_secret record;
  v_norm_answer text;
  v_is_correct boolean := false;
  v_already_solved boolean := false;
  v_xp_earned integer := 0;
  v_profile record;
  v_new_xp integer;
  v_new_level integer;
  v_new_rank text;
  v_new_badges text[];
begin
  if v_user_id is null then
    raise exception 'Oturum açmanız gerekiyor.';
  end if;

  select * into v_secret from public.case_secrets where case_id = p_case_id;
  if not found then
    raise exception 'Vaka bulunamadı.';
  end if;

  v_norm_answer := lower(trim(regexp_replace(p_answer, '\s+', ' ', 'g')));

  select exists(
    select 1 from unnest(v_secret.accepted_answers) as a
    where lower(trim(a)) = v_norm_answer
  ) into v_is_correct;

  select exists(
    select 1 from public.case_submissions
    where user_id = v_user_id and case_id = p_case_id and is_correct = true
  ) into v_already_solved;

  if v_is_correct and not v_already_solved then
    v_xp_earned := greatest(25, v_secret.xp_reward - (coalesce(p_hints_used, 0) * 15));
  end if;

  insert into public.case_submissions (user_id, case_id, submitted_answer, is_correct, hints_used, xp_earned)
  values (v_user_id, p_case_id, p_answer, v_is_correct, coalesce(p_hints_used, 0), v_xp_earned);

  select * into v_profile from public.profiles where id = v_user_id;
  v_new_xp := coalesce(v_profile.xp, 0) + v_xp_earned;
  v_new_level := floor(v_new_xp / 150) + 1;
  v_new_rank := public.compute_rank(v_new_xp);
  v_new_badges := coalesce(v_profile.badges, '{}');

  if v_is_correct and v_secret.badge_reward is not null and not (v_secret.badge_reward = any(v_new_badges)) then
    v_new_badges := array_append(v_new_badges, v_secret.badge_reward);
  end if;

  update public.profiles
  set xp = v_new_xp,
      level = v_new_level,
      rank_title = v_new_rank,
      badges = v_new_badges,
      updated_at = now()
  where id = v_user_id;

  return jsonb_build_object(
    'correct', v_is_correct,
    'already_solved', v_already_solved,
    'xp_earned', v_xp_earned,
    'explanation', case when v_is_correct then v_secret.explanation else null end,
    'total_xp', v_new_xp,
    'level', v_new_level,
    'rank_title', v_new_rank,
    'badges', v_new_badges
  );
end;
$$;

-- Örnek Vaka Cevaplarının Yüklenmesi (Seed)
insert into public.case_secrets (case_id, xp_reward, accepted_answers, badge_reward, explanation)
values
  (
    'case-01-geolocation',
    100,
    array['kadıköy', 'kadikoy', 'kadıköy istanbul', 'kadikoy istanbul', 'istanbul kadıköy'],
    'Sokak Gözlemcisi',
    'Doğru! Tramvay hattı kodu (T3 Moda), 34 plakalar, sahaf tabelası ve güneybatı yönlü deniz kenarı gölgesi konumun Kadıköy, İstanbul olduğunu kanıtlıyor.'
  ),
  (
    'case-02-sockpuppet',
    150,
    array['3', '2026', 'stok', 'tutarsız', 'sahte', 'kasım 2026', 'utc+03:00', '3 tutarsızlık'],
    'Sahte Profil Avcısı',
    'Doğru! Bio''da 2015''ten beri aktif olduğu iddia edilse de hesap açılış tarihi Kasım 2026, Londra gönderisinin saat dilimi UTC+03:00 ve profil fotoğrafı stok görsel.'
  ),
  (
    'case-03-exif',
    200,
    array['istanbul', 'photoshop', 'istanbul / photoshop', '41.0082, 28.9784', 'manipüle'],
    'Meta Veri Dedektifi',
    'Doğru! Haberde İzmir fırtınası denmesine rağmen EXIF GPS verisi İstanbul (41.0082, 28.9784) koordinatlarını, tarih 15 Temmuz yaz gününü ve yazılım alanı Adobe Photoshop düzenlemesini gösteriyor.'
  ),
  (
    'case-04-dorking',
    250,
    array['OSINT{DORK_USTASI_2026}', 'osint{dork_ustasi_2026}', '2026_butce_taslagi.pdf'],
    'Google Dork Ustası',
    'Doğru! site:ornektech.edu.tr ve filetype:pdf operatörlerini birleştirerek herkese açık dizinde unutulan gizli bütçe taslağındaki bayrağı tespit ettin.'
  ),
  (
    'case-05-phishing',
    300,
    array['g00gle-guvenlik-tr.com', 'http://evil-login-portal.example/steal', 'evil-login-portal.example', 'typosquatting'],
    'Oltalama Kalkanı',
    'Doğru! Alan adında "o" harfleri yerine "0" kullanılan typosquatting (g00gle-guvenlik-tr.com) var, SPF/DKIM başarısız ve Base64 parametresi kullanıcıyı evil-login-portal.example adresine yönlendiriyor.'
  ),
  (
    'case-06-aviation',
    220,
    array['mng704', 'mng 704', '7700'],
    'Hava Sahası İzleyicisi',
    'Doğru! MNG704 çağrı kodlu kargo uçağı Squawk 7700 (genel acil durum) yayınlıyor ve hızla LTFJ yönüne alçalıyor.'
  ),
  (
    'case-07-codeleak',
    280,
    array['OSINT{GIT_GECMISI_UNUTMAZ}', 'osint{git_gecmisi_unutmaz}', '7b91e2a'],
    'Sızıntı Avcısı',
    'Doğru! Geliştirici son commit''te token''ı silmiş olsa da Git diff geçmişinde OSINT{GIT_GECMISI_UNUTMAZ} açıkça yer alıyordu.'
  ),
  (
    'case-08-forensics',
    320,
    array['OSINT{HEX_KATMAN_2026}', 'osint{hex_katman_2026}'],
    'Adli İnceleme Uzmanı',
    'Doğru! PNG IEND işaretçisi arkasına eklenen ROT13 verisi çözüldüğünde OSINT{HEX_KATMAN_2026} elde ediliyor.'
  ),
  ('drill-phishing', 75, array['completed'], 'Hızlı Refleks', 'Oltalama hız tatbikatı tamamlandı!'),
  ('drill-dork', 75, array['completed'], 'Sorgu Nişancısı', 'Google Dork tatbikatı tamamlandı!'),
  ('drill-decoder', 75, array['completed'], 'Şifre Çözücü', 'CyberDecoder tatbikatı tamamlandı!')
on conflict (case_id) do update
set xp_reward = excluded.xp_reward,
    accepted_answers = excluded.accepted_answers,
    badge_reward = excluded.badge_reward,
    explanation = excluded.explanation;
