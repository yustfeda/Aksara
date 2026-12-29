export type NavTab = 'beranda' | 'event' | 'info' | 'quran' | 'ekta' | 'profil' | 'struktur' | 'piket';
export type InfoSubTab = 'informasi' | 'aspirasi' | 'kas';
export type QuickModalType =
  | null
  | 'proker'
  | 'kalender'
  | 'struktur'
  | 'absen'
  | 'panduan'
  | 'auth'
  | 'tulis-kata'
  | 'tulis-aspirasi'
  | 'buat-event'
  | 'buat-info'
  | 'tambah-kas'
  | 'edit-profil'
  | 'qr-modal';

export interface MemberProfile {
  uid: string;
  name: string;
  username: string;
  email: string;
  nia: string;
  nip: string;
  role: string;
  accessLevel: string;
  status: string;
  period: string;
  motto: string;
  photoURL: string;
  kelas?: string;
  sekbid?: string;
  isAdmin?: boolean;
}

export interface AksaraDivision {
  id: string;
  name: string;
  description: string;
  orderIndex: number;
  createdAt?: number;
}

export interface AksaraBanner {
  id: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  imageUrl?: string;
  school?: string;
  tag?: string;
  colorIndex?: number;
  order?: number;
}

export interface AksaraEvent {
  id: string;
  title: string;
  description: string;
  startDate: string;
  endDate?: string;
  location: string;
  sekbid: string;
  status: 'akan_datang' | 'berlangsung' | 'selesai';
  committeeCount?: number;
  committeeMembers?: string[];
  bannerId?: string;
  bannerUrl?: string;
  createdAt?: string;
  createdBy?: string;
}

/** Separate calendar schedule item (v1) — does NOT appear inside Event menu */
export interface AksaraCalendarSchedule {
  id: string;
  title: string;
  description: string;
  date: string;
  endDate?: string;
  category?: string;
  color?: 'violet' | 'blue' | 'emerald' | 'amber' | 'rose';
  createdAt?: number;
  createdBy?: string;
}

/** Login popup announcement / welcome banner config (v1) */
export interface AksaraLoginPopup {
  enabled: boolean;
  type: 'event' | 'greeting' | 'announcement';
  badgeLabel: string;
  title: string;
  highlightDate?: string;
  description: string;
  bannerId?: string;
  bannerImage?: string;
  actionTarget: 'event' | 'info' | 'proker' | 'none';
  actionLabel: string;
  updatedAt?: number;
}

export interface AksaraAnnouncement {
  id: string;
  title: string;
  content: string;
  author: string;
  authorRole?: string;
  category?: string;
  isPinned?: boolean;
  createdAt: string;
}

export interface AksaraAspirationComment {
  id: string;
  authorUid: string;
  authorName: string;
  authorRole?: string;
  authorPhoto?: string;
  isAdmin?: boolean;
  message: string;
  createdAt: number;
}

export interface AksaraAspiration {
  id: string;
  title?: string;
  message: string;
  authorName: string;
  isAnonymous: boolean;
  category?: string;
  status?: 'terkirim' | 'ditinjau' | 'selesai';
  reply?: string;
  likes?: number;
  likedBy?: Record<string, boolean>;
  comments?: AksaraAspirationComment[];
  createdAt: string;
}

export interface AksaraKasTransaction {
  id: string;
  title: string;
  type: 'masuk' | 'keluar';
  amount: number;
  date: string;
  dateLabel?: string;
  category?: string;
  notes?: string;
  recordedBy?: string;
}

export interface AksaraMeeting {
  id: string;
  title: string;
  date: string;
  location: string;
  summary: string;
  attendeesCount?: number;
}

export interface AksaraQuote {
  id: string;
  authorId?: string;
  text: string;
  authorName: string;
  authorRole?: string;
  authorPhoto?: string;
  approved: boolean;
  status?: string;
  createdAt: string;
}

export interface AksaraAttendance {
  id: string;
  eventId?: string;
  memberId?: string;
  memberName: string;
  nia: string;
  eventTitle: string;
  date: string;
  status: 'hadir' | 'izin' | 'sakit' | 'tidak_hadir';
  time?: string;
  notes?: string;
}

export interface AksaraProgramActivity {
  id: string;
  title: string;
  done: boolean;
  date?: string;
  doneAt?: number;
}

export interface AksaraProgram {
  id: string;
  title: string;
  sekbid: string;
  progress: number;
  status: 'direncanakan' | 'berjalan' | 'selesai';
  targetDate?: string;
  pic?: string;
  isKasRecurring?: boolean;
  recurringDays?: number[];
  syncToCalendar?: boolean;
  activities?: AksaraProgramActivity[];
  description?: string;
  createdAt?: number;
}

export type PiketFrequency = 'harian' | 'mingguan' | 'bulanan' | 'tahunan';

export interface AksaraPiketMemberRef {
  uid: string;
  name: string;
  nia: string;
  role?: string;
  photoURL?: string;
}

export interface AksaraPiketSchedule {
  id: string;
  programId: string;
  programTitle: string;
  sekbid: string;
  frequency: PiketFrequency;
  slotKey: string;
  slotLabel: string;
  memberUids: string[];
  members: AksaraPiketMemberRef[];
  notes?: string;
  active: boolean;
  createdAt?: number;
  updatedAt?: number;
  createdBy?: string;
}

export interface AksaraPiketAttendance {
  id: string;
  scheduleId: string;
  programId: string;
  programTitle: string;
  frequency: PiketFrequency;
  slotLabel: string;
  memberUid: string;
  memberName: string;
  nia: string;
  date: string;
  time: string;
  status: 'hadir';
  verifiedByQr: boolean;
  scannedBy?: string;
  createdAt?: number;
}

export interface AksaraPiketHoliday {
  id: string;
  date: string;
  label: string;
  createdAt?: number;
  createdBy?: string;
}

export type FloatingLinkColor = 'blue' | 'emerald' | 'violet' | 'amber' | 'rose' | 'teal';
export type FloatingLinkIcon = 'link' | 'globe' | 'sparkles' | 'megaphone' | 'calendar' | 'wallet';
export type FloatingLinkPlacement = 'floating' | 'beranda' | 'both';

export interface AksaraFloatingLink {
  id: string;
  title: string;
  url: string;
  color: FloatingLinkColor;
  icon: FloatingLinkIcon;
  placement: FloatingLinkPlacement;
  active: boolean;
  order: number;
  createdAt?: number;
}

export interface AksaraSettings {
  appUpdate?: {
    title?: string;
    message?: string;
    version?: string;
    targetVersionCode?: number;
    targetVersionName?: string;
    apkUrl?: string;
    publishedAt?: number;
    publishedBy?: string;
  };
  orgConfig?: {
    pembinaName?: string;
    pembinaTitle?: string;
    updatedAt?: number;
  };
  registrationCode?: {
    code?: string;
    updatedAt?: number;
  };
}

export interface AksaraMetadataVersions {
  [key: string]: number | undefined;
}

export interface SurahSummary {
  nomor: number;
  nama: string;
  namaLatin: string;
  jumlahAyat: number;
  tempatTurun: 'Mekah' | 'Madinah';
  arti: string;
}

export interface SurahAyat {
  nomorAyat: number;
  teksArab: string;
  teksLatin: string;
  teksIndonesia: string;
  audio?: Record<string, string>;
}
