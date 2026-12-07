export interface PhishingDrillQuestion {
  id: string;
  senderName: string;
  senderEmail: string;
  domainAge: string;
  subject: string;
  previewLink: string;
  isPhishing: boolean;
  reason: string;
}

export interface DorkDrillQuestion {
  id: string;
  task: string;
  hint: string;
  requiredTokens: string[];
  sampleAnswer: string;
}

export interface DecoderDrillQuestion {
  id: string;
  title: string;
  method: 'Base64' | 'Hex' | 'ROT13';
  cipherText: string;
  answer: string;
}

export const PHISHING_DRILL_ROUNDS: PhishingDrillQuestion[] = [
  {
    id: 'pd-1',
    senderName: 'Üniversite Öğrenci İşleri',
    senderEmail: 'duyuru@ogrenci-isleri-edu.xyz',
    domainAge: '3 gün önce',
    subject: 'Burs Ödemeniz Askıya Alındı - Acil Kimlik Doğrulama',
    previewLink: 'https://ogrenci-isleri-edu.xyz/giris',
    isPhishing: true,
    reason: 'Resmi üniversiteler .edu.tr uzantısı kullanır; .xyz uzantılı ve 3 günlük domain sahtedir.',
  },
  {
    id: 'pd-2',
    senderName: 'GitHub Security',
    senderEmail: 'noreply@github.com',
    domainAge: '18 yıl',
    subject: '[GitHub] Yeni bir SSH anahtarı hesabınıza eklendi',
    previewLink: 'https://github.com/settings/keys',
    isPhishing: false,
    reason: 'Gönderen resmi github.com alan adı, bağlantı doğrudan github.com/settings/keys sayfasına gidiyor.',
  },
  {
    id: 'pd-3',
    senderName: 'Kargo Takip Merkezi',
    senderEmail: 'teslimat@yurticikarg0-takip.com',
    domainAge: '1 gün önce',
    subject: 'Paketiniz adres hatası nedeniyle bekliyor (Ek Ücret: 14 TL)',
    previewLink: 'https://yurticikarg0-takip.com/odeme',
    isPhishing: true,
    reason: 'Alan adında "o" yerine "0" kullanılmış (typosquatting) ve acil ödeme baskısı kurulmuş.',
  },
  {
    id: 'pd-4',
    senderName: 'Microsoft Hesap Ekibi',
    senderEmail: 'security@login.microsoft.com.verify-alert.net',
    domainAge: '5 gün önce',
    subject: 'Hesabınızda şüpheli oturum açma denemesi',
    previewLink: 'https://login.microsoft.com.verify-alert.net/auth',
    isPhishing: true,
    reason: 'Subdomain hilesi! Gerçek ana alan adı microsoft.com değil, sağdaki "verify-alert.net"tir.',
  },
  {
    id: 'pd-5',
    senderName: 'Supabase Auth',
    senderEmail: 'noreply@mail.app.supabase.io',
    domainAge: '6 yıl',
    subject: 'Confirm your signup',
    previewLink: 'https://supabase.com/dashboard',
    isPhishing: false,
    reason: 'Supabase\'in resmi alt alan adı ve güvenilir doğrulama akışıdır.',
  },
];

export const DORK_DRILL_TASKS: DorkDrillQuestion[] = [
  {
    id: 'dd-1',
    task: 'Sadece "nasa.gov" sitesindeki PDF dosyalarını arayacak Dork sorgusunu yaz.',
    hint: 'site: ve filetype: operatörlerini kullan.',
    requiredTokens: ['site:nasa.gov', 'filetype:pdf'],
    sampleAnswer: 'site:nasa.gov filetype:pdf',
  },
  {
    id: 'dd-2',
    task: 'URL adresinde "admin" kelimesi geçen ".edu.tr" sayfalarını bulan sorguyu yaz.',
    hint: 'site:edu.tr ve inurl:admin operatörlerini birleştir.',
    requiredTokens: ['site:edu.tr', 'inurl:admin'],
    sampleAnswer: 'site:edu.tr inurl:admin',
  },
  {
    id: 'dd-3',
    task: 'Başlığında "index of" geçen ve "backup" kelimesini içeren açık dizinleri bul.',
    hint: 'intitle:"index of" ve backup kelimesini kullan.',
    requiredTokens: ['intitle:', 'index of', 'backup'],
    sampleAnswer: 'intitle:"index of" backup',
  },
];

export const DECODER_DRILL_PUZZLES: DecoderDrillQuestion[] = [
  {
    id: 'dec-1',
    title: 'Görev 1: URL Parametresi Çözme',
    method: 'Base64',
    cipherText: 'b3NpbnRfZGVkZWt0aWZp',
    answer: 'osint_dedektifi',
  },
  {
    id: 'dec-2',
    title: 'Görev 2: Hexadecimal Kanıt',
    method: 'Hex',
    cipherText: '4f 53 49 4e 54 32 30 32 36',
    answer: 'OSINT2026',
  },
  {
    id: 'dec-3',
    title: 'Görev 3: Sezar / ROT13 Mesajı',
    method: 'ROT13',
    cipherText: 'TVMYV_XNCV',
    answer: 'GIZLI_KAPI',
  },
];
