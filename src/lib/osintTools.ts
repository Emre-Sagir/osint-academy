import exifr from 'exifr';
import type { DorkDocument } from '../types';

export function normalizeAnswer(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR');
}

export async function computeSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface ExtractedExifResult {
  raw: Record<string, unknown>;
  latitude: number | null;
  longitude: number | null;
  dateTime: string | null;
  make: string | null;
  model: string | null;
  software: string | null;
  findings: { level: 'info' | 'warning' | 'danger'; message: string }[];
}

export async function extractExifFromFile(file: File): Promise<ExtractedExifResult> {
  let parsed: Record<string, unknown> = {};
  try {
    parsed = (await exifr.parse(file, { gps: true, tiff: true, exif: true, xmp: true })) ?? {};
  } catch {
    parsed = {};
  }

  const lat = typeof parsed.latitude === 'number' ? parsed.latitude : null;
  const lon = typeof parsed.longitude === 'number' ? parsed.longitude : null;
  const rawDate = parsed.DateTimeOriginal ?? parsed.CreateDate ?? parsed.ModifyDate ?? null;
  const dateTime = rawDate instanceof Date ? rawDate.toISOString() : rawDate ? String(rawDate) : null;
  const make = parsed.Make ? String(parsed.Make) : null;
  const model = parsed.Model ? String(parsed.Model) : null;
  const software = parsed.Software ? String(parsed.Software) : null;

  const findings: ExtractedExifResult['findings'] = [];

  if (Object.keys(parsed).length === 0) {
    findings.push({
      level: 'warning',
      message: 'EXIF meta verisi bulunamadı. Görsel WhatsApp/sosyal medya üzerinden indirilmiş veya bilinçli olarak temizlenmiş olabilir.',
    });
  } else {
    findings.push({
      level: 'info',
      message: `${Object.keys(parsed).length} adet EXIF/XMP alanı okundu.`,
    });
  }

  if (software && /(photoshop|gimp|canva|lightroom|snapseed|picsart)/i.test(software)) {
    findings.push({
      level: 'danger',
      message: `Düzenleme yazılımı izi tespit edildi: "${software}". Görsel orijinal ham çekim olmayabilir.`,
    });
  }

  if (lat !== null && lon !== null) {
    findings.push({
      level: 'info',
      message: `GPS koordinatı tespit edildi: ${lat.toFixed(5)}, ${lon.toFixed(5)}`,
    });
  } else if (Object.keys(parsed).length > 0) {
    findings.push({
      level: 'warning',
      message: 'Kamera meta verisi mevcut ancak GPS konumu bulunmuyor.',
    });
  }

  return { raw: parsed, latitude: lat, longitude: lon, dateTime, make, model, software, findings };
}

export async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&accept-language=tr`,
    );
    if (!res.ok) return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
    const data = await res.json();
    return data.display_name || `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lon.toFixed(4)}`;
  }
}

export async function fetchHistoricalWeather(
  lat: number,
  lon: number,
  isoDate: string,
): Promise<string | null> {
  const dateOnly = isoDate.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOnly)) return null;

  try {
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${dateOnly}&end_date=${dateOnly}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=auto`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    const maxT = data?.daily?.temperature_2m_max?.[0];
    const minT = data?.daily?.temperature_2m_min?.[0];
    const rain = data?.daily?.precipitation_sum?.[0];
    if (maxT === undefined) return null;

    const rainText = rain > 1 ? `Yağışlı (${rain} mm)` : 'Yağışsız / Açık';
    return `${dateOnly} tarihinde konumda sıcaklık ${minT}°C – ${maxT}°C, durum: ${rainText}`;
  } catch {
    return null;
  }
}

export function evaluateGoogleDork(query: string, docs: DorkDocument[]): DorkDocument[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const tokens = trimmed.match(/(?:[^\s"]+|"[^"]*")+/g) ?? [];
  let siteFilter = '';
  let fileTypeFilter = '';
  let inUrlFilter = '';
  let inTitleFilter = '';
  const keywords: string[] = [];

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower.startsWith('site:')) {
      siteFilter = lower.slice(5);
    } else if (lower.startsWith('filetype:') || lower.startsWith('ext:')) {
      fileTypeFilter = lower.split(':')[1];
    } else if (lower.startsWith('inurl:')) {
      inUrlFilter = lower.slice(6).replace(/"/g, '');
    } else if (lower.startsWith('intitle:')) {
      inTitleFilter = lower.slice(8).replace(/"/g, '');
    } else {
      keywords.push(lower.replace(/"/g, ''));
    }
  }

  return docs.filter((doc) => {
    const urlLower = doc.url.toLowerCase();
    const titleLower = doc.title.toLowerCase();
    const fullText = `${urlLower} ${titleLower} ${doc.snippet.toLowerCase()}`;

    if (siteFilter && !urlLower.includes(siteFilter)) return false;
    if (fileTypeFilter && doc.fileType !== fileTypeFilter) return false;
    if (inUrlFilter && !urlLower.includes(inUrlFilter)) return false;
    if (inTitleFilter && !titleLower.includes(inTitleFilter)) return false;
    return keywords.every((kw) => fullText.includes(kw));
  });
}

export function decodeBase64Safe(input: string): string {
  try {
    return atob(input.trim());
  } catch {
    return 'Geçersiz Base64 verisi.';
  }
}

export function encodeBase64Safe(input: string): string {
  try {
    return btoa(input);
  } catch {
    return 'Base64 kodlama hatası.';
  }
}

export function decodeHexSafe(input: string): string {
  const clean = input.replace(/[^0-9a-fA-F]/g, '');
  if (!clean || clean.length % 2 !== 0) return 'Geçersiz Hex dizisi.';
  let out = '';
  for (let i = 0; i < clean.length; i += 2) {
    out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
  }
  return out;
}

export function encodeHexSafe(input: string): string {
  return Array.from(input)
    .map((ch) => ch.charCodeAt(0).toString(16).padStart(2, '0'))
    .join(' ');
}

export function applyRot13(input: string): string {
  return input.replace(/[a-zA-Z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

export interface DnsRecordResult {
  type: string;
  records: { name: string; data: string; ttl: number }[];
}

export async function lookupDnsOverHttps(domain: string): Promise<DnsRecordResult[]> {
  const cleanDomain = domain.trim().replace(/^https?:\/\//, '').split('/')[0];
  if (!cleanDomain) return [];

  const types = ['A', 'MX', 'TXT'];
  const results = await Promise.all(
    types.map(async (type) => {
      try {
        const res = await fetch(
          `https://dns.google/resolve?name=${encodeURIComponent(cleanDomain)}&type=${type}`,
        );
        if (!res.ok) return { type, records: [] };
        const json = await res.json();
        const ans = Array.isArray(json.Answer) ? json.Answer : [];
        return {
          type,
          records: ans.map((r: { name: string; data: string; TTL: number }) => ({
            name: r.name,
            data: r.data,
            ttl: r.TTL,
          })),
        };
      } catch {
        return { type, records: [] };
      }
    }),
  );
  return results;
}

export interface GitHubUserRecon {
  login: string;
  name: string | null;
  bio: string | null;
  company: string | null;
  location: string | null;
  public_repos: number;
  followers: number;
  created_at: string;
  avatar_url: string;
  html_url: string;
}

export async function lookupGitHubUser(username: string): Promise<GitHubUserRecon | null> {
  const clean = username.trim().replace(/^@/, '');
  if (!clean) return null;
  const res = await fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`);
  if (!res.ok) return null;
  return (await res.json()) as GitHubUserRecon;
}
