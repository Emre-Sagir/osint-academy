export type CaseCategory =
  | 'geolocation'
  | 'sockpuppet'
  | 'exif'
  | 'dorking'
  | 'phishing'
  | 'aviation'
  | 'codeleak'
  | 'forensics';

export type CaseDifficulty = 'Kolay' | 'Orta' | 'Zor';

export interface GeolocationHotspot {
  id: string;
  label: string;
  xPercent: number;
  yPercent: number;
  detail: string;
}

export interface SockpuppetPost {
  id: string;
  date: string;
  text: string;
  meta: string;
  isSuspicious: boolean;
  flagLabel?: string;
}

export interface DorkDocument {
  id: string;
  url: string;
  title: string;
  fileType: 'pdf' | 'html' | 'xlsx' | 'txt';
  snippet: string;
  secretFlag?: string;
}

export interface PhishingArtifact {
  fromDisplay: string;
  fromEmail: string;
  replyTo: string;
  subject: string;
  spf: 'PASS' | 'FAIL';
  dkim: 'PASS' | 'FAIL';
  domainAgeDays: number;
  body: string;
  ctaUrl: string;
  encodedPayload: string;
}

export interface FlightTrack {
  callsign: string;
  airline: string;
  aircraft: string;
  origin: string;
  altitudeFt: number;
  speedKts: number;
  heading: number;
  squawk: string;
  lastCoord: string;
  note: string;
  flagged?: boolean;
}

export interface RepoCommit {
  hash: string;
  author: string;
  date: string;
  message: string;
  filePath: string;
  diffLines: { type: 'ctx' | 'add' | 'del'; text: string }[];
}

export interface ForensicsArtifact {
  fileName: string;
  mimeType: string;
  magicBytes: string;
  hexPreview: string[];
  extractedStrings: string[];
  rot13Hint: string;
}

export interface CaseItem {
  id: string;
  number: number;
  title: string;
  category: CaseCategory;
  categoryLabel: string;
  difficulty: CaseDifficulty;
  xpReward: number;
  badgeReward: string;
  estimatedMinutes: number;
  summary: string;
  briefing: string;
  question: string;
  placeholder: string;
  hints: string[];
  mentorContext: string;
  geolocationData?: {
    sceneTitle: string;
    targetLat: number;
    targetLng: number;
    hotspots: GeolocationHotspot[];
  };
  sockpuppetData?: {
    handle: string;
    displayName: string;
    bio: string;
    joinedAt: string;
    avatarNote: string;
    followers: number;
    following: number;
    posts: SockpuppetPost[];
  };
  exifCaseData?: {
    claim: string;
    fileName: string;
    fileSize: string;
    claimedLocation: string;
    claimedDate: string;
    extracted: Record<string, string | number>;
    gps: { lat: number; lng: number };
  };
  dorkCaseData?: {
    targetDomain: string;
    objective: string;
    documents: DorkDocument[];
  };
  phishingData?: PhishingArtifact;
  aviationData?: {
    radarTimeUtc: string;
    sectorName: string;
    flights: FlightTrack[];
  };
  codeLeakData?: {
    repoName: string;
    ownerHandle: string;
    commits: RepoCommit[];
  };
  forensicsData?: ForensicsArtifact;
}

export interface UserProfile {
  id: string;
  username: string;
  full_name: string;
  xp: number;
  level: number;
  rank_title: string;
  badges: string[];
  email?: string;
}

export interface SubmissionRecord {
  id: string;
  case_id: string;
  submitted_answer: string;
  is_correct: boolean;
  hints_used: number;
  xp_earned: number;
  notes?: string;
  created_at: string;
}

export interface VerifyResult {
  correct: boolean;
  already_solved: boolean;
  xp_earned: number;
  explanation: string | null;
  total_xp: number;
  level: number;
  rank_title: string;
  badges: string[];
}

export interface ExifLabRecord {
  id: string;
  file_name: string;
  file_hash: string;
  latitude: number | null;
  longitude: number | null;
  location_name: string | null;
  weather_summary: string | null;
  exif_json: Record<string, unknown>;
  analyst_notes: string;
  created_at: string;
}

export interface MentorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}
