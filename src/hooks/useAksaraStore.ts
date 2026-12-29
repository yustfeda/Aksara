import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import {
  ref,
  onValue,
  set,
  update,
  push,
  remove,
  get,
} from 'firebase/database';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  updateProfile,
  type User,
} from 'firebase/auth';
import { adminAuth, adminRtdb, auth as userAuth, rtdb as userRtdb } from '../lib/firebase';
import { calcProgramProgress, normalizeSafeUrl, toImageSrc } from '../utils/format';
import { getEffectiveTodayHoliday, getTodayIsoDate } from '../utils/piket';
import {
  readCachedNode,
  writeCachedNode,
  readCachedVersions,
  writeCachedVersions,
  updateCachedVersion,
} from '../utils/localCache';
import type {
  AksaraAnnouncement,
  AksaraAspiration,
  AksaraAspirationComment,
  AksaraAttendance,
  AksaraBanner,
  AksaraCalendarSchedule,
  AksaraDivision,
  AksaraEvent,
  AksaraFloatingLink,
  AksaraKasTransaction,
  AksaraLoginPopup,
  AksaraMeeting,
  AksaraMetadataVersions,
  AksaraPiketAttendance,
  AksaraPiketHoliday,
  AksaraPiketMemberRef,
  AksaraPiketSchedule,
  AksaraProgram,
  AksaraProgramActivity,
  AksaraQuote,
  AksaraSettings,
  FloatingLinkColor,
  FloatingLinkIcon,
  FloatingLinkPlacement,
  MemberProfile,
  PiketFrequency,
} from '../types/aksara';

const MEMBER_SESSION_KEY = 'aksara_rtdb_member_id';
const ADMIN_MEMBER_SESSION_KEY = 'aksara_admin_member_id_v1';

type RawMap = Record<string, Record<string, unknown>>;

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function objToEntries(val: unknown): Array<{ id: string; data: Record<string, unknown> }> {
  if (!isRecord(val)) return [];
  const entries: Array<{ id: string; data: Record<string, unknown> }> = [];
  for (const [id, item] of Object.entries(val)) {
    if (isRecord(item)) {
      entries.push({ id, data: item });
    }
  }
  return entries;
}

function toIsoDate(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number') {
    const ms = val < 1e12 ? val * 1000 : val;
    return new Date(ms).toISOString();
  }
  return String(val);
}

function asStr(obj: Record<string, unknown>, keys: string[], fallback = ''): string {
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === 'string' && v.trim() !== '') return v.trim();
  }
  return fallback;
}

function asNum(obj: Record<string, unknown>, keys: string[], fallback = 0): number {
  for (const key of keys) {
    const v = obj[key];
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    if (typeof v === 'string' && v.trim() !== '' && !Number.isNaN(Number(v))) return Number(v);
  }
  return fallback;
}

function formatHandle(raw: string): string {
  const clean = raw.trim().replace(/^@+/, '');
  return clean ? '@' + clean : '@anggota';
}

function normalizeHandle(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}

function mapMemberRecord(
  id: string,
  d: Record<string, unknown>,
  fallbackEmail = '',
  fallbackName = '',
  fallbackPhoto = ''
): MemberProfile {
  const email = asStr(d, ['email'], fallbackEmail);
  const fullName = asStr(
    d,
    ['fullName', 'name', 'nama', 'namaLengkap', 'displayName'],
    fallbackName || email.split('@')[0] || 'Anggota OSIS'
  );
  const rawUser = asStr(
    d,
    ['username', 'handle'],
    email.split('@')[0] || fullName.toLowerCase().replace(/\s+/g, '')
  );
  const rawPhoto = asStr(
    d,
    [
      'photoBase64',
      'avatarBase64',
      'imageBase64',
      'photo',
      'photoURL',
      'photoUrl',
      'foto',
      'fotoBase64',
      'fotoUrl',
      'fotoURL',
      'avatar',
      'imageUrl',
    ],
    fallbackPhoto
  );
  const accessLevel = asStr(d, ['role', 'accessLevel', 'akses', 'level'], 'ANGGOTA').toUpperCase();
  const roleLabel = asStr(d, ['jabatan', 'statusJabatan', 'position'], 'Anggota OSIS');

  return {
    uid: id,
    name: fullName,
    username: formatHandle(rawUser),
    email,
    nia: asStr(d, ['nia', 'nomorAnggota', 'memberId'], '-'),
    nip: asStr(d, ['nis', 'nip', 'nisn'], '-'),
    role: roleLabel,
    accessLevel,
    status: asStr(d, ['statusAktif', 'status', 'statusOsis', 'keanggotaan'], 'AKTIF').toUpperCase(),
    period: asStr(d, ['periode', 'period', 'periodeKabinet'], '2026 / 2027'),
    motto: asStr(d, ['motto', 'bio', 'kutipan'], ''),
    photoURL: toImageSrc(rawPhoto),
    kelas: asStr(d, ['kelas', 'class'], '-'),
    sekbid: asStr(d, ['sekbid', 'divisi'], '-'),
    isAdmin: accessLevel.includes('ADMIN') || accessLevel.includes('SUPER'),
  };
}

function mapBanners(val: unknown): AksaraBanner[] {
  const list: AksaraBanner[] = objToEntries(val).map(({ id, data: d }) => {
    const tagLabel = asStr(d, ['tagLabel', 'badge', 'label', 'tag'], 'KABINET AKSARA');
    return {
      id,
      badge: tagLabel,
      tag: tagLabel,
      title: asStr(d, ['title', 'judul'], ''),
      subtitle: asStr(d, ['subtitle', 'deskripsi', 'description'], ''),
      imageUrl: toImageSrc(
        asStr(d, ['imageBase64', 'bannerBase64', 'photoBase64', 'imageUrl', 'imageURL', 'image', 'photo'])
      ),
      colorIndex: asNum(d, ['colorIndex'], 0),
      order: asNum(d, ['orderIndex', 'order', 'urutan'], 0),
    };
  });
  list.sort((a, b) => (a.order || 0) - (b.order || 0));
  return list;
}

function mapCash(val: unknown): AksaraKasTransaction[] {
  const list: AksaraKasTransaction[] = objToEntries(val).map(({ id, data: d }) => {
    const hasBool = typeof d.isIncome === 'boolean';
    const rawType = asStr(d, ['type', 'jenis', 'tipe'], '').toLowerCase();
    const isIncome = hasBool
      ? Boolean(d.isIncome)
      : !(rawType.includes('keluar') || rawType.includes('expense') || rawType.includes('out'));
    const dateLabel = asStr(d, ['dateLabel'], '');
    return {
      id,
      title: asStr(d, ['title', 'judul', 'keterangan'], 'Transaksi Kas'),
      type: isIncome ? 'masuk' : 'keluar',
      amount: asNum(d, ['amount', 'nominal', 'jumlah'], 0),
      date: toIsoDate(d.createdAt ?? d.date ?? d.tanggal),
      dateLabel: dateLabel || undefined,
      category: asStr(d, ['category', 'kategori'], 'Kas OSIS'),
      notes: asStr(d, ['notes', 'catatan'], ''),
      recordedBy: asStr(d, ['picName', 'recordedBy', 'bendahara'], ''),
    };
  });
  list.sort((a, b) => b.date.localeCompare(a.date));
  return list;
}

function mapDivisions(val: unknown): AksaraDivision[] {
  const list: AksaraDivision[] = objToEntries(val).map(({ id, data: d }) => ({
    id,
    name: asStr(d, ['name', 'title', 'nama'], 'Divisi OSIS'),
    description: asStr(d, ['description', 'deskripsi'], ''),
    orderIndex: asNum(d, ['orderIndex', 'order'], 0),
    createdAt: asNum(d, ['createdAt'], 0) || undefined,
  }));
  list.sort((a, b) => a.orderIndex - b.orderIndex);
  return list;
}

function mapQuotes(val: unknown): AksaraQuote[] {
  const list: AksaraQuote[] = objToEntries(val).map(({ id, data: d }) => {
    const rawStatus = asStr(d, ['status'], 'APPROVED').toUpperCase();
    const isApproved =
      typeof d.approved === 'boolean'
        ? d.approved
        : rawStatus === 'APPROVED' || rawStatus === 'ACTIVE' || rawStatus === 'PUBLISHED';
    return {
      id,
      authorId: asStr(d, ['authorId'], '') || undefined,
      text: asStr(d, ['quoteText', 'text', 'quote', 'isi'], ''),
      authorName: asStr(d, ['authorName', 'nama', 'author'], 'Anggota OSIS'),
      authorRole: asStr(d, ['authorKelas', 'authorRole', 'kelas', 'role'], '-'),
      authorPhoto: toImageSrc(
        asStr(d, ['authorPhotoBase64', 'photoBase64', 'authorPhoto', 'photoURL', 'photoUrl', 'foto'])
      ),
      approved: isApproved,
      status: rawStatus,
      createdAt: toIsoDate(d.createdAt ?? d.tanggal),
    };
  });
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return list;
}

function mapEvents(val: unknown): AksaraEvent[] {
  const list: AksaraEvent[] = objToEntries(val).map(({ id, data: d }) => {
    const rawStatus = asStr(d, ['status'], 'akan_datang').toLowerCase();
    const status: AksaraEvent['status'] = rawStatus.includes('selesai')
      ? 'selesai'
      : rawStatus.includes('berlangsung') || rawStatus.includes('aktif')
        ? 'berlangsung'
        : 'akan_datang';
    const committeeMembers = Array.isArray(d.committeeMembers)
      ? (d.committeeMembers as string[])
      : isRecord(d.committeeMembers)
        ? (Object.values(d.committeeMembers) as string[])
        : [];
    return {
      id,
      title: asStr(d, ['title', 'judul', 'name', 'nama'], 'Event OSIS'),
      description: asStr(d, ['description', 'deskripsi'], ''),
      startDate: toIsoDate(d.startDate ?? d.tanggalMulai ?? d.tanggal ?? d.date),
      endDate: toIsoDate(d.endDate ?? d.tanggalSelesai),
      location: asStr(d, ['location', 'lokasi', 'tempat'], '-'),
      sekbid: asStr(d, ['sekbid', 'divisi', 'category', 'kategori'], 'OSIS'),
      status,
      committeeMembers,
      committeeCount: asNum(d, ['committeeCount', 'jumlahPanitia'], committeeMembers.length),
      bannerId: asStr(d, ['bannerId'], '') || undefined,
      bannerUrl: toImageSrc(
        asStr(d, ['bannerBase64', 'imageBase64', 'bannerUrl', 'imageUrl', 'photoBase64'], '')
      ) || undefined,
      createdAt: toIsoDate(d.createdAt),
      createdBy: asStr(d, ['createdBy', 'author'], ''),
    };
  });
  list.sort((a, b) => (b.startDate || b.createdAt || '').localeCompare(a.startDate || a.createdAt || ''));
  return list;
}

/** Separate calendar schedules mapper (v1) */
function mapCalendarSchedules(val: unknown): AksaraCalendarSchedule[] {
  const validColors: Array<NonNullable<AksaraCalendarSchedule['color']>> = [
    'violet',
    'blue',
    'emerald',
    'amber',
    'rose',
  ];
  const list: AksaraCalendarSchedule[] = objToEntries(val)
    .map(({ id, data: d }) => {
      const rawDate = toIsoDate(d.date ?? d.startDate ?? d.tanggal);
      const date = rawDate.includes('T') ? rawDate.slice(0, 10) : rawDate;
      if (!date) return null;
      const rawEnd = toIsoDate(d.endDate ?? d.tanggalSelesai);
      const endDate = rawEnd ? (rawEnd.includes('T') ? rawEnd.slice(0, 10) : rawEnd) : undefined;
      const rawColor = asStr(d, ['color'], 'violet') as NonNullable<AksaraCalendarSchedule['color']>;
      return {
        id,
        title: asStr(d, ['title', 'judul', 'name'], 'Jadwal OSIS'),
        description: asStr(d, ['description', 'deskripsi', 'notes'], ''),
        date,
        endDate: endDate || undefined,
        category: asStr(d, ['category', 'kategori'], 'Jadwal OSIS'),
        color: validColors.includes(rawColor) ? rawColor : 'violet',
        createdAt: asNum(d, ['createdAt'], 0) || undefined,
        createdBy: asStr(d, ['createdBy'], '') || undefined,
      } as AksaraCalendarSchedule;
    })
    .filter((item): item is AksaraCalendarSchedule => Boolean(item));
  list.sort((a, b) => a.date.localeCompare(b.date));
  return list;
}

function mapPiketSchedules(val: unknown): AksaraPiketSchedule[] {
  const validFreq: PiketFrequency[] = ['harian', 'mingguan', 'bulanan', 'tahunan'];
  const list: AksaraPiketSchedule[] = objToEntries(val)
    .map(({ id, data: d }) => {
      const programTitle = asStr(d, ['programTitle', 'prokerTitle'], '');
      if (!programTitle) return null;
      const rawFreq = asStr(d, ['frequency', 'tipe'], 'harian').toLowerCase();
      const frequency: PiketFrequency = validFreq.includes(rawFreq as PiketFrequency)
        ? (rawFreq as PiketFrequency)
        : 'harian';
      const memberUids: string[] = Array.isArray(d.memberUids)
        ? d.memberUids.map((x) => String(x)).filter(Boolean)
        : [];
      const membersArr: AksaraPiketMemberRef[] = Array.isArray(d.members)
        ? (d.members as unknown[])
            .filter((x): x is Record<string, unknown> => isRecord(x))
            .map((m) => ({
              uid: asStr(m, ['uid', 'id'], ''),
              name: asStr(m, ['name', 'nama'], 'Anggota'),
              nia: asStr(m, ['nia'], '-'),
              role: asStr(m, ['role', 'jabatan'], '') || undefined,
              photoURL: asStr(m, ['photoURL'], '') || undefined,
            }))
            .filter((m) => m.uid || m.name)
        : [];
      return {
        id,
        programId: asStr(d, ['programId'], ''),
        programTitle,
        sekbid: asStr(d, ['sekbid', 'division'], 'OSIS'),
        frequency,
        slotKey: asStr(d, ['slotKey'], '1-senin'),
        slotLabel: asStr(d, ['slotLabel'], 'Senin'),
        memberUids: memberUids.length ? memberUids : membersArr.map((m) => m.uid).filter(Boolean),
        members: membersArr,
        notes: asStr(d, ['notes', 'catatan'], '') || undefined,
        active: d.active !== false,
        createdAt: asNum(d, ['createdAt'], 0) || undefined,
        updatedAt: asNum(d, ['updatedAt'], 0) || undefined,
        createdBy: asStr(d, ['createdBy'], '') || undefined,
      } as AksaraPiketSchedule;
    })
    .filter((item): item is AksaraPiketSchedule => Boolean(item));
  list.sort((a, b) => a.programTitle.localeCompare(b.programTitle) || a.slotKey.localeCompare(b.slotKey));
  return list;
}

function mapPiketAttendance(val: unknown): AksaraPiketAttendance[] {
  const validFreq: PiketFrequency[] = ['harian', 'mingguan', 'bulanan', 'tahunan'];
  const list: AksaraPiketAttendance[] = objToEntries(val)
    .map(({ id, data: d }) => {
      const rawFreq = asStr(d, ['frequency'], 'harian').toLowerCase();
      const frequency: PiketFrequency = validFreq.includes(rawFreq as PiketFrequency)
        ? (rawFreq as PiketFrequency)
        : 'harian';
      return {
        id,
        scheduleId: asStr(d, ['scheduleId'], ''),
        programId: asStr(d, ['programId'], ''),
        programTitle: asStr(d, ['programTitle'], 'Program Kerja'),
        frequency,
        slotLabel: asStr(d, ['slotLabel'], '-'),
        memberUid: asStr(d, ['memberUid', 'memberId'], ''),
        memberName: asStr(d, ['memberName', 'nama'], 'Anggota'),
        nia: asStr(d, ['nia'], '-'),
        date: asStr(d, ['date'], ''),
        time: asStr(d, ['time'], '-'),
        status: 'hadir' as const,
        verifiedByQr: d.verifiedByQr !== false,
        scannedBy: asStr(d, ['scannedBy'], '') || undefined,
        createdAt: asNum(d, ['createdAt'], 0) || undefined,
      } as AksaraPiketAttendance;
    })
    .filter((r) => Boolean(r.scheduleId && r.memberName));
  list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return list;
}

function mapPiketHolidays(val: unknown): AksaraPiketHoliday[] {
  const todayStr = getTodayIsoDate();
  const list: AksaraPiketHoliday[] = objToEntries(val)
    .map(({ id, data: d }) => {
      const date = asStr(d, ['date', 'tanggal'], '').slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < todayStr) return null;
      return {
        id,
        date,
        label: asStr(d, ['label', 'name', 'keterangan', 'title'], 'Hari Libur'),
        createdAt: asNum(d, ['createdAt'], 0) || undefined,
        createdBy: asStr(d, ['createdBy'], '') || undefined,
      } as AksaraPiketHoliday;
    })
    .filter((item): item is AksaraPiketHoliday => Boolean(item));
  list.sort((a, b) => a.date.localeCompare(b.date));
  return list;
}

/** Login popup config mapper (v1) */
function mapLoginPopup(val: unknown): AksaraLoginPopup | null {
  if (!isRecord(val)) return null;
  const rawType = asStr(val, ['type'], 'event');
  const type: AksaraLoginPopup['type'] =
    rawType === 'greeting' || rawType === 'announcement' ? rawType : 'event';
  const rawTarget = asStr(val, ['actionTarget'], 'event');
  const actionTarget: AksaraLoginPopup['actionTarget'] =
    rawTarget === 'info' || rawTarget === 'proker' || rawTarget === 'none' ? rawTarget : 'event';
  return {
    enabled: Boolean(val.enabled),
    type,
    badgeLabel: asStr(val, ['badgeLabel'], 'EVENT SPESIAL'),
    title: asStr(val, ['title'], ''),
    highlightDate: asStr(val, ['highlightDate'], '') || undefined,
    description: asStr(val, ['description'], ''),
    bannerId: asStr(val, ['bannerId'], '') || undefined,
    bannerImage: toImageSrc(asStr(val, ['bannerBase64', 'bannerImage', 'imageBase64'], '')) || undefined,
    actionTarget,
    actionLabel: asStr(val, ['actionLabel'], 'Lihat Event'),
    updatedAt: asNum(val, ['updatedAt'], 0) || undefined,
  };
}

function mapInfos(val: unknown): AksaraAnnouncement[] {
  const list: AksaraAnnouncement[] = objToEntries(val).map(({ id, data: d }) => ({
    id,
    title: asStr(d, ['title', 'judul'], 'Pengumuman OSIS'),
    content: asStr(d, ['content', 'isi', 'description', 'body'], ''),
    author: asStr(d, ['author', 'authorName', 'createdBy'], 'Admin OSIS'),
    authorRole: asStr(d, ['authorRole', 'jabatan'], ''),
    category: asStr(d, ['category', 'kategori'], 'Pengumuman'),
    isPinned: Boolean(d.isPinned || d.pinned),
    createdAt: toIsoDate(d.createdAt ?? d.tanggal ?? d.date),
  }));
  list.sort(
    (a, b) => Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) || b.createdAt.localeCompare(a.createdAt)
  );
  return list;
}

function sanitizeRtdbKey(raw: string): string {
  return raw.trim().replace(/[.#$[\]/]/g, '_');
}

function mapAspirations(val: unknown): AksaraAspiration[] {
  const list: AksaraAspiration[] = objToEntries(val).map(({ id, data: d }) => {
    const rawStatus = asStr(d, ['status'], 'terkirim').toLowerCase();
    const status: AksaraAspiration['status'] = rawStatus.includes('selesai')
      ? 'selesai'
      : rawStatus.includes('tinjau') || rawStatus.includes('proses')
        ? 'ditinjau'
        : 'terkirim';
    const isAnon = Boolean(d.isAnonymous || d.anonim || d.anonymous);

    const likedBy: Record<string, boolean> = {};
    if (isRecord(d.likedBy)) {
      for (const [uidKey, liked] of Object.entries(d.likedBy)) {
        if (liked) likedBy[uidKey] = true;
      }
    }
    const hasLikedByField = isRecord(d.likedBy);
    const likedByCount = Object.keys(likedBy).length;
    const accumulatedLikes = hasLikedByField
      ? likedByCount
      : asNum(d, ['likes', 'dukungan', 'votes'], 0);

    const comments: AksaraAspirationComment[] = objToEntries(d.comments)
      .map(({ id: cid, data: cd }) => {
        const message = asStr(cd, ['message', 'text', 'isi', 'komentar'], '');
        if (!message) return null;
        return {
          id: cid,
          authorUid: asStr(cd, ['authorUid', 'uid'], ''),
          authorName: asStr(cd, ['authorName', 'nama', 'author'], 'Anggota'),
          authorRole: asStr(cd, ['authorRole', 'role'], '') || undefined,
          authorPhoto: asStr(cd, ['authorPhoto', 'photoURL'], '') || undefined,
          isAdmin: Boolean(cd.isAdmin),
          message,
          createdAt: asNum(cd, ['createdAt', 'timestamp'], 0) || Date.parse(toIsoDate(cd.createdAt)) || 0,
        } as AksaraAspirationComment;
      })
      .filter((c): c is AksaraAspirationComment => Boolean(c));
    comments.sort((a, b) => a.createdAt - b.createdAt);

    return {
      id,
      title: asStr(d, ['title', 'judul'], ''),
      message: asStr(d, ['message', 'isi', 'content', 'aspirasi'], ''),
      authorName: isAnon ? 'Anonim' : asStr(d, ['authorName', 'nama', 'author'], 'Siswa'),
      isAnonymous: isAnon,
      category: asStr(d, ['category', 'kategori'], 'Umum'),
      status,
      reply: asStr(d, ['reply', 'tanggapan', 'response'], ''),
      likes: accumulatedLikes,
      likedBy,
      comments,
      createdAt: toIsoDate(d.createdAt ?? d.tanggal ?? d.date),
    };
  });
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return list;
}

function mapMeetings(val: unknown): AksaraMeeting[] {
  const list: AksaraMeeting[] = objToEntries(val).map(({ id, data: d }) => ({
    id,
    title: asStr(d, ['title', 'judul', 'agenda'], 'Rapat OSIS'),
    date: toIsoDate(d.date ?? d.tanggal ?? d.createdAt),
    location: asStr(d, ['location', 'lokasi', 'tempat'], '-'),
    summary: asStr(d, ['summary', 'notulen', 'description', 'isi'], ''),
    attendeesCount: asNum(d, ['attendeesCount', 'jumlahHadir'], 0),
  }));
  list.sort((a, b) => b.date.localeCompare(a.date));
  return list;
}

function mapAttendance(val: unknown): AksaraAttendance[] {
  const list: AksaraAttendance[] = objToEntries(val).map(({ id, data: d }) => {
    const rawStatus = asStr(d, ['status', 'kehadiran'], 'hadir').toLowerCase();
    const status: AksaraAttendance['status'] = rawStatus.includes('izin')
      ? 'izin'
      : rawStatus.includes('sakit')
        ? 'sakit'
        : rawStatus.includes('tidak') || rawStatus.includes('alpha') || rawStatus.includes('absen')
          ? 'tidak_hadir'
          : 'hadir';
    return {
      id,
      eventId: asStr(d, ['eventId'], '') || undefined,
      memberId: asStr(d, ['memberId', 'userId', 'uid'], '') || undefined,
      memberName: asStr(d, ['memberName', 'nama', 'name'], 'Anggota'),
      nia: asStr(d, ['nia', 'nomorAnggota'], '-'),
      eventTitle: asStr(d, ['eventTitle', 'event', 'acara'], 'Kegiatan OSIS'),
      date: toIsoDate(d.date ?? d.tanggal ?? d.createdAt),
      status,
      time: asStr(d, ['time', 'jam', 'waktu'], '-'),
      notes: asStr(d, ['notes', 'keterangan'], ''),
    };
  });
  list.sort((a, b) => b.date.localeCompare(a.date));
  return list;
}

function mapPrograms(val: unknown): AksaraProgram[] {
  const list: AksaraProgram[] = objToEntries(val).map(({ id, data: d }) => {
    const rawActivities = d.activities;
    const activities: AksaraProgramActivity[] = Array.isArray(rawActivities)
      ? rawActivities
          .filter((a) => isRecord(a))
          .map((a, idx) => ({
            id: asStr(a, ['id'], `act_${idx}`),
            title: asStr(a, ['title', 'name', 'nama'], 'Kegiatan'),
            done: Boolean(a.done || a.completed || a.terlaksana),
            date: asStr(a, ['date', 'tanggal'], '') || undefined,
            doneAt: asNum(a, ['doneAt'], 0) || undefined,
          }))
      : isRecord(rawActivities)
        ? Object.entries(rawActivities)
            .filter(([, a]) => isRecord(a))
            .map(([aid, a]) => {
              const rec = a as Record<string, unknown>;
              return {
                id: aid,
                title: asStr(rec, ['title', 'name', 'nama'], 'Kegiatan'),
                done: Boolean(rec.done || rec.completed || rec.terlaksana),
                date: asStr(rec, ['date', 'tanggal'], '') || undefined,
                doneAt: asNum(rec, ['doneAt'], 0) || undefined,
              };
            })
        : [];

    const recurringDays: number[] = Array.isArray(d.recurringDays)
      ? d.recurringDays
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 31)
          .sort((a, b) => a - b)
      : isRecord(d.recurringDays)
        ? Object.values(d.recurringDays)
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= 31)
            .sort((a, b) => a - b)
        : [];

    const isKasRecurring =
      Boolean(d.isKasRecurring) ||
      (recurringDays.length > 0 && asStr(d, ['title', 'name', 'judul', 'nama'], '').toLowerCase().includes('kas'));

    const computedProgress = calcProgramProgress(
      activities,
      asNum(d, ['progress', 'progressPercent', 'progres'], 0)
    );
    const rawStatus = asStr(d, ['status'], 'berjalan').toLowerCase();
    const status: AksaraProgram['status'] =
      activities.length > 0 && computedProgress >= 100
        ? 'selesai'
        : rawStatus.includes('selesai')
          ? 'selesai'
          : rawStatus.includes('rencana')
            ? 'direncanakan'
            : 'berjalan';

    let targetDate = '';
    if (!isKasRecurring) {
      const rawTarget = d.targetDate ?? d.target ?? d.tanggal ?? d.targetMillis;
      if (typeof rawTarget === 'number' && Number.isFinite(rawTarget) && rawTarget > 0) {
        const ms = rawTarget < 1e12 ? rawTarget * 1000 : rawTarget;
        const dt = new Date(ms);
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const day = String(dt.getDate()).padStart(2, '0');
        targetDate = `${y}-${m}-${day}`;
      } else {
        const iso = toIsoDate(rawTarget);
        targetDate = iso.includes('T') ? iso.slice(0, 10) : iso;
      }
    }

    return {
      id,
      title: asStr(d, ['title', 'name', 'judul', 'nama'], 'Program Kerja'),
      sekbid: asStr(d, ['sekbid', 'division', 'divisi'], 'OSIS'),
      progress: computedProgress,
      status,
      targetDate,
      pic: asStr(d, ['pic', 'picName', 'penanggungJawab'], '-'),
      isKasRecurring,
      recurringDays,
      syncToCalendar: d.syncToCalendar !== false,
      activities,
      description: asStr(d, ['description', 'deskripsi'], ''),
      createdAt: asNum(d, ['createdAt'], 0) || undefined,
    };
  });
  list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  return list;
}

function mapFloatingLinks(val: unknown): AksaraFloatingLink[] {
  const validColors: FloatingLinkColor[] = ['blue', 'emerald', 'violet', 'amber', 'rose', 'teal'];
  const validIcons: FloatingLinkIcon[] = ['link', 'globe', 'sparkles', 'megaphone', 'calendar', 'wallet'];
  const validPlacements: FloatingLinkPlacement[] = ['floating', 'beranda', 'both'];

  const list: AksaraFloatingLink[] = objToEntries(val)
    .map(({ id, data: d }) => {
      const safeUrl = normalizeSafeUrl(asStr(d, ['url', 'link', 'href'], ''));
      if (!safeUrl) return null;
      const colorRaw = asStr(d, ['color'], 'blue') as FloatingLinkColor;
      const iconRaw = asStr(d, ['icon'], 'link') as FloatingLinkIcon;
      const placeRaw = asStr(d, ['placement'], 'floating') as FloatingLinkPlacement;
      return {
        id,
        title: asStr(d, ['title', 'label', 'nama'], 'Tautan'),
        url: safeUrl,
        color: validColors.includes(colorRaw) ? colorRaw : 'blue',
        icon: validIcons.includes(iconRaw) ? iconRaw : 'link',
        placement: validPlacements.includes(placeRaw) ? placeRaw : 'floating',
        active: d.active !== false,
        order: asNum(d, ['order', 'orderIndex'], 0),
        createdAt: asNum(d, ['createdAt'], 0) || undefined,
      } as AksaraFloatingLink;
    })
    .filter((item): item is AksaraFloatingLink => item !== null);
  list.sort((a, b) => a.order - b.order || (a.createdAt || 0) - (b.createdAt || 0));
  return list;
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function verifySaltedHash(password: string, storedHash: string): Promise<boolean> {
  if (!storedHash || !storedHash.includes('$') || typeof crypto === 'undefined' || !crypto.subtle) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 2) return false;
  const [saltB64, expectedB64] = parts;
  if (!saltB64 || !expectedB64) return false;

  try {
    const saltBytes = base64ToBytes(saltB64);
    const expectedBytes = base64ToBytes(expectedB64);
    const enc = new TextEncoder();
    const pwBytes = enc.encode(password);

    const combo1 = new Uint8Array(saltBytes.length + pwBytes.length);
    combo1.set(saltBytes, 0);
    combo1.set(pwBytes, saltBytes.length);
    const h1 = new Uint8Array(await crypto.subtle.digest('SHA-256', combo1));
    if (constantTimeEqual(h1, expectedBytes)) return true;

    const combo2 = new Uint8Array(pwBytes.length + saltBytes.length);
    combo2.set(pwBytes, 0);
    combo2.set(saltBytes, pwBytes.length);
    const h2 = new Uint8Array(await crypto.subtle.digest('SHA-256', combo2));
    if (constantTimeEqual(h2, expectedBytes)) return true;

    const keyMaterial = await crypto.subtle.importKey('raw', pwBytes, 'PBKDF2', false, ['deriveBits']);
    const saltBuf = new Uint8Array(saltBytes).buffer;
    for (const iterations of [10000, 12000, 20000, 65536, 100000]) {
      const derived = await crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt: saltBuf, iterations, hash: 'SHA-256' },
        keyMaterial,
        expectedBytes.length * 8
      );
      if (constantTimeEqual(new Uint8Array(derived), expectedBytes)) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function compressImageToRawBase64(file: File, maxSize = 420, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64Only = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        resolve(base64Only);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

function formatShortDateLabel(date = new Date()): string {
  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function sanitizeMembersMap(val: unknown): RawMap {
  const clean: RawMap = {};
  if (!isRecord(val)) return clean;
  for (const [id, item] of Object.entries(val)) {
    if (isRecord(item)) {
      const rest = { ...item };
      // Strip encrypted mobile-only blob to reduce memory & IndexedDB usage
      delete rest.adminSealedCredential;
      clean[id] = rest;
    }
  }
  return clean;
}

export interface AksaraAppConfig {
  schoolName: string;
  cabinetName: string;
  cabinetPeriod: string;
  generation: string;
  contactEmail: string;
  instagram: string;
  appVersion: string;
}

const DEFAULT_APP_CONFIG: AksaraAppConfig = {
  schoolName: 'Filial SMP Negeri 2 Cileles',
  cabinetName: 'KABINET AKSARA',
  cabinetPeriod: '2026 / 2027',
  generation: 'Osis 2nd Generation',
  contactEmail: 'filialsmpn2cileles@gmail.com',
  instagram: 'filial_smpn2_cileles',
  appVersion: 'v1.0 (Build 1)',
};

export interface AdminProfileInfo {
  displayName: string;
  username: string;
  photoURL: string;
}

export interface UserPermissions {
  isAdmin: boolean;
  canManageKas: boolean;
  canManageInfo: boolean;
  canManageEvents: boolean;
  canModerateQuotes: boolean;
}

export function useAksaraStore(mode: 'user' | 'admin' = 'user') {
  const isAdminScope = mode === 'admin';
  const auth = isAdminScope ? adminAuth : userAuth;
  const rtdb = isAdminScope ? adminRtdb : userRtdb;
  const activeSessionKey = isAdminScope ? ADMIN_MEMBER_SESSION_KEY : MEMBER_SESSION_KEY;

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [memberSessionId, setMemberSessionId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(activeSessionKey);
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const isRegisteringRef = useRef(false);

  // Live RTDB nodes (hydrated immediately from local IndexedDB cache; downloaded ONLY on version change!)
  const [adminMeta, setAdminMeta] = useState<{ username: string; updatedAt?: number } | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfileInfo | null>(null);
  const [rawMembersMap, setRawMembersMap] = useState<RawMap>({});
  const [banners, setBanners] = useState<AksaraBanner[]>([]);
  const [kasTransactions, setKasTransactions] = useState<AksaraKasTransaction[]>([]);
  const [divisions, setDivisions] = useState<AksaraDivision[]>([]);
  const [rawQuotes, setRawQuotes] = useState<AksaraQuote[]>([]);
  const [metadataVersions, setMetadataVersions] = useState<AksaraMetadataVersions>(() =>
    readCachedVersions()
  );
  const [settings, setSettings] = useState<AksaraSettings>({});
  const regCodeRef = useRef<string>('');

  // Optional extended nodes
  const [events, setEvents] = useState<AksaraEvent[]>([]);
  const [announcements, setAnnouncements] = useState<AksaraAnnouncement[]>([]);
  const [aspirations, setAspirations] = useState<AksaraAspiration[]>([]);
  const [meetings, setMeetings] = useState<AksaraMeeting[]>([]);
  const [attendance, setAttendance] = useState<AksaraAttendance[]>([]);
  const [programs, setPrograms] = useState<AksaraProgram[]>([]);
  const [floatingLinks, setFloatingLinks] = useState<AksaraFloatingLink[]>([]);
  const [calendarSchedules, setCalendarSchedules] = useState<AksaraCalendarSchedule[]>([]);
  const [piketSchedules, setPiketSchedules] = useState<AksaraPiketSchedule[]>([]);
  const [piketAttendance, setPiketAttendance] = useState<AksaraPiketAttendance[]>([]);
  const [piketHolidays, setPiketHolidays] = useState<AksaraPiketHoliday[]>([]);
  const [loginPopup, setLoginPopup] = useState<AksaraLoginPopup | null>(null);
  const [seenProkerIds, setSeenProkerIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aksara_seen_prokers_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [seenEventIds, setSeenEventIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aksara_seen_events_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [seenInfoIds, setSeenInfoIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aksara_seen_infos_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [seenAspirationIds, setSeenAspirationIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('aksara_seen_aspirations_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed.filter((x) => typeof x === 'string');
      }
    } catch {
      // ignore
    }
    return [];
  });
  const [regCodeDisplay, setRegCodeDisplay] = useState<string>('');

  const [permissionDeniedCols, setPermissionDeniedCols] = useState<string[]>([]);
  const [favoriteSurahs, setFavoriteSurahs] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('aksara_fav_surahs');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Keep raw node snapshots in refs for instant local updates on write
  const rawMembersRef = useRef<RawMap>({});
  const rawBannersRef = useRef<unknown>(null);
  const rawCashRef = useRef<unknown>(null);
  const rawDivisionsRef = useRef<unknown>(null);
  const rawQuotesRef = useRef<unknown>(null);
  const rawEventsRef = useRef<unknown>(null);
  const rawInfosRef = useRef<unknown>(null);
  const rawAspirationsRef = useRef<unknown>(null);
  const rawProgramsRef = useRef<unknown>(null);
  const rawFloatingLinksRef = useRef<unknown>(null);
  const rawCalendarSchedulesRef = useRef<unknown>(null);
  const rawAttendanceRef = useRef<unknown>(null);
  const rawPiketSchedulesRef = useRef<unknown>(null);
  const rawPiketAttendanceRef = useRef<unknown>(null);
  const rawPiketHolidaysRef = useRef<unknown>(null);
  const purgingHolidayIdsRef = useRef<Set<string>>(new Set());
  const rawAdminProfileRef = useRef<Record<string, unknown> | null>(null);
  const inFlightNodesRef = useRef<Set<string>>(new Set());

  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem('aksara_fav_surahs', JSON.stringify(favoriteSurahs));
    } catch {
      // ignore
    }
  }, [favoriteSurahs]);

  const toggleFavoriteSurah = useCallback((nomor: number) => {
    setFavoriteSurahs((prev) =>
      prev.includes(nomor) ? prev.filter((n) => n !== nomor) : [...prev, nomor].sort((a, b) => a - b)
    );
  }, []);

  // Apply parsed payload for any RTDB node
  const applyNodePayload = useCallback((cacheKey: string, val: unknown) => {
    switch (cacheKey) {
      case 'admin': {
        if (isRecord(val)) {
          setAdminMeta({
            username: asStr(val, ['username'], 'admin'),
            updatedAt: asNum(val, ['updatedAt'], 0) || undefined,
          });
        } else {
          setAdminMeta(null);
        }
        break;
      }
      case 'adminProfile': {
        if (isRecord(val)) {
          rawAdminProfileRef.current = val;
          setAdminProfile({
            displayName: asStr(val, ['displayName', 'name'], 'Admin OSIS'),
            username: formatHandle(asStr(val, ['username'], 'admin')),
            photoURL: toImageSrc(
              asStr(val, ['photoBase64', 'avatarBase64', 'imageBase64', 'photo', 'photoURL', 'photoUrl'])
            ),
          });
        } else {
          rawAdminProfileRef.current = null;
          setAdminProfile(null);
        }
        break;
      }
      case 'members': {
        const clean = sanitizeMembersMap(val);
        rawMembersRef.current = clean;
        setRawMembersMap(clean);
        setMembersLoaded(true);
        break;
      }
      case 'banners': {
        rawBannersRef.current = val;
        setBanners(mapBanners(val));
        break;
      }
      case 'cash': {
        rawCashRef.current = val;
        setKasTransactions(mapCash(val));
        break;
      }
      case 'divisions': {
        rawDivisionsRef.current = val;
        setDivisions(mapDivisions(val));
        break;
      }
      case 'userQuotes': {
        rawQuotesRef.current = val;
        setRawQuotes(mapQuotes(val));
        break;
      }
      case 'appUpdate': {
        setSettings((prev) => {
          if (!isRecord(val)) {
            const copy = { ...prev };
            delete copy.appUpdate;
            return copy;
          }
          return {
            ...prev,
            appUpdate: {
              title: asStr(val, ['title'], ''),
              message: asStr(val, ['message'], ''),
              version: asStr(val, ['version'], ''),
              targetVersionCode: asNum(val, ['targetVersionCode'], 0) || undefined,
              targetVersionName: asStr(val, ['targetVersionName'], ''),
              apkUrl: asStr(val, ['apkUrl'], ''),
              publishedAt: asNum(val, ['publishedAt'], 0) || undefined,
              publishedBy: asStr(val, ['publishedBy'], ''),
            },
          };
        });
        break;
      }
      case 'orgConfig': {
        setSettings((prev) => {
          if (!isRecord(val)) {
            const copy = { ...prev };
            delete copy.orgConfig;
            return copy;
          }
          return {
            ...prev,
            orgConfig: {
              pembinaName: asStr(val, ['pembinaName'], ''),
              pembinaTitle: asStr(val, ['pembinaTitle'], ''),
              updatedAt: asNum(val, ['updatedAt'], 0) || undefined,
            },
          };
        });
        break;
      }
      case 'regCode': {
        if (isRecord(val)) {
          const code = asStr(val, ['code'], '');
          regCodeRef.current = code;
          setRegCodeDisplay(code);
          setSettings((prev) => ({
            ...prev,
            registrationCode: { updatedAt: asNum(val, ['updatedAt'], 0) || undefined },
          }));
        } else {
          regCodeRef.current = '';
          setRegCodeDisplay('');
        }
        break;
      }
      case 'events': {
        rawEventsRef.current = val;
        setEvents(mapEvents(val));
        break;
      }
      case 'infos': {
        rawInfosRef.current = val;
        setAnnouncements(mapInfos(val));
        break;
      }
      case 'aspirations': {
        rawAspirationsRef.current = val;
        setAspirations(mapAspirations(val));
        break;
      }
      case 'meetings': {
        setMeetings(mapMeetings(val));
        break;
      }
      case 'attendance': {
        rawAttendanceRef.current = val;
        setAttendance(mapAttendance(val));
        break;
      }
      case 'workPrograms': {
        rawProgramsRef.current = val;
        setPrograms(mapPrograms(val));
        break;
      }
      case 'floatingLinks': {
        rawFloatingLinksRef.current = val;
        setFloatingLinks(mapFloatingLinks(val));
        break;
      }
      case 'calendarSchedules': {
        rawCalendarSchedulesRef.current = val;
        setCalendarSchedules(mapCalendarSchedules(val));
        break;
      }
      case 'loginPopup': {
        setLoginPopup(mapLoginPopup(val));
        break;
      }
      default:
        break;
    }
  }, []);

  const bumpVersionLocalAndRemote = useCallback(async (key: string) => {
    const now = Date.now();
    updateCachedVersion(key, now);
    setMetadataVersions((prev) => ({ ...prev, [key]: now }));
    await set(ref(rtdb, `metadata/versions/${key}`), now).catch(() => {});
  }, []);

  // 1. Auth state listener (strictly isolated between user portal `/` and admin console `/adminlog`)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthLoading(false);
    });
    return () => unsub();
  }, [auth]);

  // 2. Version-Gated Local Cache + Selective Download Engine
  // Hydrates immediately from IndexedDB cache, then listens ONLY to lightweight `metadata/versions`.
  // Downloads a node from RTDB ONLY when its version number changed OR it is not cached locally!
  useEffect(() => {
    let active = true;
    const permErrors = new Set<string>();
    const markPermErr = (node: string, err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('permission')) {
        permErrors.add(node);
        if (active) setPermissionDeniedCols(Array.from(permErrors));
      }
    };

    const versionedPaths: Array<{ versionKey: string; rtdbPath: string }> = [
      { versionKey: 'adminProfile', rtdbPath: 'admin_profile' },
      { versionKey: 'banners', rtdbPath: 'banners' },
      { versionKey: 'cash', rtdbPath: 'cash' },
      { versionKey: 'divisions', rtdbPath: 'divisions' },
      { versionKey: 'members', rtdbPath: 'members' },
      { versionKey: 'userQuotes', rtdbPath: 'user_quotes' },
      { versionKey: 'appUpdate', rtdbPath: 'settings/appUpdate' },
      { versionKey: 'orgConfig', rtdbPath: 'settings/orgConfig' },
      { versionKey: 'regCode', rtdbPath: 'settings/registrationCode' },
      { versionKey: 'events', rtdbPath: 'events' },
      { versionKey: 'infos', rtdbPath: 'infos' },
      { versionKey: 'aspirations', rtdbPath: 'aspirations' },
      { versionKey: 'workPrograms', rtdbPath: 'work_programs' },
      { versionKey: 'floatingLinks', rtdbPath: 'floatingLinks' },
    ];

    const extraPaths: Array<{ cacheKey: string; rtdbPath: string }> = [
      { cacheKey: 'admin', rtdbPath: 'admin' },
      { cacheKey: 'meetings', rtdbPath: 'meetings' },
      { cacheKey: 'attendance', rtdbPath: 'attendance' },
    ];

    const localCacheExists = new Set<string>();
    const localCacheEmpty = new Set<string>();

    const fetchAndCacheNode = async (cacheKey: string, rtdbPath: string, targetVersion?: number) => {
      if (inFlightNodesRef.current.has(cacheKey)) return;
      inFlightNodesRef.current.add(cacheKey);
      try {
        const snap = await get(ref(rtdb, rtdbPath));
        if (!active) return;
        const val = snap.val();
        // Never persist sensitive hash/key fields inside `admin` cache
        let toStore: unknown = val;
        if (cacheKey === 'admin' && isRecord(val)) {
          toStore = {
            username: asStr(val, ['username'], 'admin'),
            updatedAt: asNum(val, ['updatedAt'], 0) || undefined,
          };
        }
        await writeCachedNode(cacheKey, toStore);
        localCacheExists.add(cacheKey);
        if (typeof targetVersion === 'number') {
          updateCachedVersion(cacheKey, targetVersion);
          setMetadataVersions((prev) => ({ ...prev, [cacheKey]: targetVersion }));
        }
        applyNodePayload(cacheKey, toStore);
      } catch (err) {
        markPermErr(cacheKey, err);
      } finally {
        inFlightNodesRef.current.delete(cacheKey);
      }
    };

    let unsubVersions: (() => void) | null = null;
    let unsubAdminUpdated: (() => void) | null = null;

    (async () => {
      // Step A: Hydrate all local cached payloads instantly (zero network!)
      const allKeys = [
        ...versionedPaths.map((p) => p.versionKey),
        ...extraPaths.map((p) => p.cacheKey),
      ];
      await Promise.all(
        allKeys.map(async (key) => {
          const cached = await readCachedNode(key);
          if (!active) return;
          if (cached.found) {
            localCacheExists.add(key);
            if (cached.value == null) localCacheEmpty.add(key);
            applyNodePayload(key, cached.value);
          }
        })
      );

      if (!active) return;

      // Step B: Subscribe ONLY to lightweight `metadata/versions`
      unsubVersions = onValue(
        ref(rtdb, 'metadata/versions'),
        (snap) => {
          if (!active) return;
          const remoteVal = snap.val();
          const remoteVersions: Record<string, number> = {};
          if (isRecord(remoteVal)) {
            for (const [k, v] of Object.entries(remoteVal)) {
              if (typeof v === 'number' && Number.isFinite(v)) remoteVersions[k] = v;
            }
          }
          const localVersions = readCachedVersions();

          for (const { versionKey, rtdbPath } of versionedPaths) {
            const remoteV = remoteVersions[versionKey];
            const localV = localVersions[versionKey];
            const hasCache = localCacheExists.has(versionKey);
            const forceWorkProgramSync = versionKey === 'workPrograms' && localCacheEmpty.has('workPrograms');

            // Download ONLY when local cache doesn't exist yet OR remote version changed!
            const needsDownload =
              !hasCache ||
              forceWorkProgramSync ||
              (typeof remoteV === 'number' && remoteV !== localV);

            if (needsDownload) {
              localCacheEmpty.delete(versionKey);
              void fetchAndCacheNode(versionKey, rtdbPath, remoteV);
            }
          }

          // Persist remote version keys that aren't mapped to UI nodes without forcing downloads
          const mergedVersions = { ...localVersions };
          for (const [k, v] of Object.entries(remoteVersions)) {
            if (!versionedPaths.some((p) => p.versionKey === k)) {
              mergedVersions[k] = v;
            }
          }
          writeCachedVersions(mergedVersions);
          setMetadataVersions((prev) => ({ ...prev, ...remoteVersions }));
        },
        (err) => markPermErr('metadata', err)
      );

      // Step C: Lightweight watch on `admin/updatedAt` so we only fetch `admin` when it changes or isn't cached
      unsubAdminUpdated = onValue(
        ref(rtdb, 'admin/updatedAt'),
        (snap) => {
          if (!active) return;
          const remoteTs = typeof snap.val() === 'number' ? snap.val() : 0;
          const localVersions = readCachedVersions();
          if (!localCacheExists.has('admin') || (remoteTs && remoteTs !== localVersions.admin)) {
            void fetchAndCacheNode('admin', 'admin', remoteTs || undefined);
          }
        },
        () => {}
      );

      // Fetch extra optional collections only if not cached locally
      for (const { cacheKey, rtdbPath } of extraPaths) {
        if (cacheKey === 'admin') continue;
        if (!localCacheExists.has(cacheKey)) {
          void fetchAndCacheNode(cacheKey, rtdbPath);
        }
      }
    })();

    // Step D (v1): Live listeners for lightweight real-time synced nodes
    const unsubFloating = onValue(
      ref(rtdb, 'floatingLinks'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawFloatingLinksRef.current = val;
        setFloatingLinks(mapFloatingLinks(val));
        void writeCachedNode('floatingLinks', val);
      },
      () => {}
    );
    const unsubCal = onValue(
      ref(rtdb, 'calendar_schedules'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawCalendarSchedulesRef.current = val;
        setCalendarSchedules(mapCalendarSchedules(val));
      },
      () => {}
    );
    const unsubAttendance = onValue(
      ref(rtdb, 'attendance'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawAttendanceRef.current = val;
        setAttendance(mapAttendance(val));
        void writeCachedNode('attendance', val);
      },
      () => {}
    );
    const unsubPiketSchedules = onValue(
      ref(rtdb, 'piket_schedules'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawPiketSchedulesRef.current = val;
        setPiketSchedules(mapPiketSchedules(val));
      },
      () => {}
    );
    const unsubPiketAttendance = onValue(
      ref(rtdb, 'piket_attendance'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawPiketAttendanceRef.current = val;
        setPiketAttendance(mapPiketAttendance(val));
      },
      () => {}
    );
    const unsubPiketHolidays = onValue(
      ref(rtdb, 'piket_holidays'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        const todayStr = getTodayIsoDate();
        const cleanedMap: Record<string, Record<string, unknown>> = {};
        const expiredIds: string[] = [];

        for (const { id, data: d } of objToEntries(val)) {
          const date = asStr(d, ['date', 'tanggal'], '').slice(0, 10);
          if (/^\d{4}-\d{2}-\d{2}$/.test(date) && date < todayStr) {
            expiredIds.push(id);
          } else {
            cleanedMap[id] = d;
          }
        }

        rawPiketHolidaysRef.current = cleanedMap;
        setPiketHolidays(mapPiketHolidays(cleanedMap));
        void writeCachedNode('piketHolidays', cleanedMap);

        // Permanently remove expired holiday entries from cloud database
        for (const expiredId of expiredIds) {
          if (purgingHolidayIdsRef.current.has(expiredId)) continue;
          purgingHolidayIdsRef.current.add(expiredId);
          void remove(ref(rtdb, `piket_holidays/${expiredId}`)).catch(() => {
            // Read-only accounts may not have delete permission; local & UI stay purged.
          });
        }
      },
      () => {}
    );
    const unsubPopup = onValue(
      ref(rtdb, 'settings/loginPopup'),
      (snap) => {
        if (!active) return;
        setLoginPopup(mapLoginPopup(snap.val()));
      },
      () => {}
    );
    const unsubEvents = onValue(
      ref(rtdb, 'events'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawEventsRef.current = val;
        setEvents(mapEvents(val));
        void writeCachedNode('events', val);
      },
      () => {}
    );
    const unsubInfos = onValue(
      ref(rtdb, 'infos'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawInfosRef.current = val;
        setAnnouncements(mapInfos(val));
        void writeCachedNode('infos', val);
      },
      () => {}
    );
    const unsubAspirations = onValue(
      ref(rtdb, 'aspirations'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawAspirationsRef.current = val;
        setAspirations(mapAspirations(val));
        void writeCachedNode('aspirations', val);
      },
      () => {}
    );
    const unsubPrograms = onValue(
      ref(rtdb, 'work_programs'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawProgramsRef.current = val;
        setPrograms(mapPrograms(val));
        void writeCachedNode('workPrograms', val);
      },
      () => {}
    );
    const unsubDivisions = onValue(
      ref(rtdb, 'divisions'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawDivisionsRef.current = val;
        setDivisions(mapDivisions(val));
        void writeCachedNode('divisions', val);
      },
      () => {}
    );
    const unsubBanners = onValue(
      ref(rtdb, 'banners'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawBannersRef.current = val;
        setBanners(mapBanners(val));
        void writeCachedNode('banners', val);
      },
      () => {}
    );
    const unsubCash = onValue(
      ref(rtdb, 'cash'),
      (snap) => {
        if (!active) return;
        const val = snap.val();
        rawCashRef.current = val;
        setKasTransactions(mapCash(val));
        void writeCachedNode('cash', val);
      },
      () => {}
    );

    return () => {
      active = false;
      if (unsubVersions) unsubVersions();
      if (unsubAdminUpdated) unsubAdminUpdated();
      unsubFloating();
      unsubCal();
      unsubAttendance();
      unsubPiketSchedules();
      unsubPiketAttendance();
      unsubPiketHolidays();
      unsubPopup();
      unsubEvents();
      unsubInfos();
      unsubAspirations();
      unsubPrograms();
      unsubDivisions();
      unsubBanners();
      unsubCash();
    };
  }, [applyNodePayload, rtdb]);

  // Derived members list (safe: excludes credential hashes)
  const members = useMemo<MemberProfile[]>(() => {
    const list = Object.entries(rawMembersMap).map(([id, data]) => mapMemberRecord(id, data));
    list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [rawMembersMap]);

  const authMatchedMember = useMemo<MemberProfile | null>(() => {
    if (authUser) {
      const emailLower = (authUser.email || '').toLowerCase();
      if (rawMembersMap[authUser.uid]) {
        return mapMemberRecord(
          authUser.uid,
          rawMembersMap[authUser.uid],
          authUser.email || '',
          authUser.displayName || '',
          authUser.photoURL || ''
        );
      }
      if (emailLower) {
        const entry = Object.entries(rawMembersMap).find(
          ([, d]) => asStr(d, ['email']).toLowerCase() === emailLower
        );
        if (entry) {
          return mapMemberRecord(
            entry[0],
            entry[1],
            authUser.email || '',
            authUser.displayName || '',
            authUser.photoURL || ''
          );
        }
      }
      return null;
    }

    if (memberSessionId && rawMembersMap[memberSessionId]) {
      return mapMemberRecord(memberSessionId, rawMembersMap[memberSessionId]);
    }
    return null;
  }, [authUser, memberSessionId, rawMembersMap]);

  // Enforce strict separation: a pure Admin auth account (no member record) can NEVER stay signed in on the user portal `/`
  const isPureAdminAuth = Boolean(authUser && !authMatchedMember);
  const isAuthenticated = isAdminScope
    ? Boolean(authUser || memberSessionId)
    : Boolean((authUser && authMatchedMember) || memberSessionId);

  useEffect(() => {
    if (isAdminScope) return;
    if (!membersLoaded || isRegisteringRef.current) return;
    if (authUser && !authMatchedMember) {
      setAuthUser(null);
      void signOut(auth).catch(() => {});
    }
  }, [auth, authMatchedMember, authUser, isAdminScope, membersLoaded]);

  // Strict RBAC synced 100% with the mobile app Admin Panel:
  // ONLY reads the database access-level field (`member.role`) & `statusAktif` — NEVER display title `jabatan`!
  // Also supports optional future boolean permission flags if Admin adds them to a member record.
  const permissions = useMemo<UserPermissions>(() => {
    const isAuthAdminAccount = isAdminScope && isPureAdminAuth;
    if (isAuthAdminAccount) {
      return {
        isAdmin: true,
        canManageKas: true,
        canManageInfo: true,
        canManageEvents: true,
        canModerateQuotes: true,
      };
    }

    if (!authMatchedMember) {
      return {
        isAdmin: false,
        canManageKas: false,
        canManageInfo: false,
        canManageEvents: false,
        canModerateQuotes: false,
      };
    }

    const status = (authMatchedMember.status || 'AKTIF').toUpperCase();
    if (status !== 'AKTIF') {
      return {
        isAdmin: false,
        canManageKas: false,
        canManageInfo: false,
        canManageEvents: false,
        canModerateQuotes: false,
      };
    }

    const rawMember = rawMembersMap[authMatchedMember.uid] || {};
    const nestedPerms = isRecord(rawMember.permissions) ? rawMember.permissions : {};
    const lvl = (authMatchedMember.accessLevel || 'ANGGOTA').trim().toUpperCase();

    const flag = (key: string): boolean =>
      rawMember[key] === true || nestedPerms[key] === true;

    const isAppointedAdmin =
      lvl.includes('ADMIN') ||
      lvl.includes('SUPER') ||
      lvl === 'PEMBINA' ||
      flag('isAdmin');

    const isKetuaOrWakil =
      lvl === 'KETUA OSIS' ||
      lvl === 'KETUA' ||
      lvl.includes('WAKIL KETUA') ||
      lvl === 'WAKIL';

    const isSekretaris = lvl.includes('SEKRETARIS');
    const isBendahara = lvl.includes('BENDAHARA') || lvl.includes('KEUANGAN');
    const isFullLeader = isAppointedAdmin || isKetuaOrWakil;

    return {
      isAdmin: isAppointedAdmin,
      canManageKas: isFullLeader || isBendahara || flag('canManageKas'),
      canManageInfo: isFullLeader || isSekretaris || flag('canManageInfo'),
      canManageEvents: isFullLeader || isSekretaris || flag('canManageEvents'),
      canModerateQuotes: isFullLeader || isSekretaris || flag('canModerateQuotes'),
    };
  }, [authMatchedMember, isAdminScope, isPureAdminAuth, rawMembersMap]);

  const isAdmin = permissions.isAdmin;

  const profile = useMemo<MemberProfile | null>(() => {
    if (!isAuthenticated) return null;

    if (authMatchedMember) {
      return {
        ...authMatchedMember,
        isAdmin,
      };
    }

    if (isAdminScope && authUser) {
      const displayName =
        adminProfile?.displayName || authUser.displayName || authUser.email?.split('@')[0] || 'Admin OSIS';
      const username = adminProfile?.username || formatHandle(adminMeta?.username || 'admin');
      return {
        uid: authUser.uid,
        name: displayName,
        username,
        email: authUser.email || '',
        nia: 'ADMIN-OSIS',
        nip: '-',
        role: settings.orgConfig?.pembinaTitle || 'Administrator OSIS',
        accessLevel: 'ADMIN',
        status: 'AKTIF',
        period: DEFAULT_APP_CONFIG.cabinetPeriod,
        motto: settings.orgConfig?.pembinaName ? `Pembina: ${settings.orgConfig.pembinaName}` : '',
        photoURL: adminProfile?.photoURL || toImageSrc(authUser.photoURL),
        kelas: 'Pengurus Inti',
        sekbid: 'Inti / Admin',
        isAdmin: true,
      };
    }

    return null;
  }, [adminMeta?.username, adminProfile, authMatchedMember, authUser, isAdmin, isAdminScope, isAuthenticated, settings.orgConfig]);

  const appConfig = useMemo<AksaraAppConfig>(() => {
    const versionLabel = settings.appUpdate?.targetVersionName
      ? `${settings.appUpdate.targetVersionName}${
          settings.appUpdate.targetVersionCode ? ` (Build ${settings.appUpdate.targetVersionCode})` : ''
        }`
      : settings.appUpdate?.version || DEFAULT_APP_CONFIG.appVersion;
    return {
      ...DEFAULT_APP_CONFIG,
      appVersion: versionLabel,
    };
  }, [settings.appUpdate]);

  // Enrich quotes with live Base64 member photos AND admin_profile photo
  const quotes = useMemo(() => {
    const photoById = new Map<string, string>();
    const photoByName = new Map<string, string>();
    members.forEach((m) => {
      if (m.photoURL) {
        photoById.set(m.uid, m.photoURL);
        photoByName.set(m.name.toLowerCase(), m.photoURL);
      }
    });
    if (adminProfile?.photoURL) {
      photoById.set('admin', adminProfile.photoURL);
      photoByName.set(adminProfile.displayName.toLowerCase(), adminProfile.photoURL);
      photoByName.set(normalizeHandle(adminProfile.username), adminProfile.photoURL);
    }
    if (profile?.photoURL) {
      photoById.set(profile.uid, profile.photoURL);
      photoByName.set(profile.name.toLowerCase(), profile.photoURL);
    }
    return rawQuotes
      .filter((q) => q.text.trim() !== '')
      .map((q) => ({
        ...q,
        authorPhoto:
          (q.authorId && photoById.get(q.authorId)) ||
          q.authorPhoto ||
          photoByName.get(q.authorName.toLowerCase()) ||
          '',
      }));
  }, [adminProfile, members, profile, rawQuotes]);

  const approvedQuotes = useMemo(() => quotes.filter((q) => q.approved), [quotes]);
  const pendingQuotes = useMemo(() => quotes.filter((q) => !q.approved), [quotes]);

  const kasStats = useMemo(() => {
    const masuk = kasTransactions.filter((t) => t.type === 'masuk').reduce((acc, t) => acc + t.amount, 0);
    const keluar = kasTransactions.filter((t) => t.type === 'keluar').reduce((acc, t) => acc + t.amount, 0);
    return { masuk, keluar, balance: masuk - keluar };
  }, [kasTransactions]);

  const activeEventsCount = useMemo(
    () => events.filter((e) => e.status !== 'selesai').length,
    [events]
  );

  const attendanceStats = useMemo(() => {
    const scopeList =
      mode === 'admin'
        ? attendance
        : !profile
          ? []
          : attendance.filter((a) => {
              const uid = (profile.uid || '').trim();
              const nia = (profile.nia || '').trim().toLowerCase();
              const name = (profile.name || '').trim().toLowerCase();
              if (uid && a.memberId && a.memberId === uid) return true;
              if (nia && nia !== '-' && (a.nia || '').trim().toLowerCase() === nia) return true;
              if (name && (a.memberName || '').trim().toLowerCase() === name) return true;
              return false;
            });
    const hadir = scopeList.filter((a) => a.status === 'hadir').length;
    const tidakHadir = scopeList.filter((a) => a.status !== 'hadir').length;
    return { hadir, tidakHadir };
  }, [attendance, mode, profile]);

  // Absence notifications for logged-in user:
  // ONLY shown while the referenced Event still exists in `events`!
  // Rekap Absen (`attendance`) is NEVER deleted when an event is removed,
  // while the user's absence alert automatically disappears once the event is gone.
  const myAbsenceNotifications = useMemo(() => {
    if (!profile) return [];
    const existingIds = new Set(events.map((e) => e.id));
    const existingTitles = new Set(events.map((e) => e.title.trim().toLowerCase()));
    const myNia = (profile.nia || '').trim().toUpperCase();
    const myName = (profile.name || '').trim().toLowerCase();

    return attendance.filter((a) => {
      if (a.status !== 'tidak_hadir') return false;
      const isMe =
        (a.memberId && a.memberId === profile.uid) ||
        (myNia && myNia !== '-' && myNia !== 'ADMIN-OSIS' && a.nia.trim().toUpperCase() === myNia) ||
        (myName && a.memberName.trim().toLowerCase() === myName);
      if (!isMe) return false;
      if (a.eventId) return existingIds.has(a.eventId);
      return existingTitles.has(a.eventTitle.trim().toLowerCase());
    });
  }, [attendance, events, profile]);

  // New menu notification badge counts (v1)
  const unseenProkerCount = useMemo(() => {
    if (programs.length === 0) return 0;
    const seenSet = new Set(seenProkerIds);
    return programs.filter((p) => !seenSet.has(p.id)).length;
  }, [programs, seenProkerIds]);

  const unseenEventCount = useMemo(() => {
    if (events.length === 0) return 0;
    const seenSet = new Set(seenEventIds);
    return events.filter((e) => !seenSet.has(e.id)).length;
  }, [events, seenEventIds]);

  const unseenInfoCount = useMemo(() => {
    if (announcements.length === 0) return 0;
    const seenSet = new Set(seenInfoIds);
    return announcements.filter((i) => !seenSet.has(i.id)).length;
  }, [announcements, seenInfoIds]);

  const unseenAspirationCount = useMemo(() => {
    if (aspirations.length === 0) return 0;
    const seenSet = new Set(seenAspirationIds);
    return aspirations.filter((a) => !seenSet.has(a.id)).length;
  }, [aspirations, seenAspirationIds]);

  const markProkersSeen = useCallback(() => {
    const allIds = programs.map((p) => p.id);
    setSeenProkerIds(allIds);
    try {
      localStorage.setItem('aksara_seen_prokers_v1', JSON.stringify(allIds));
    } catch {
      // ignore
    }
  }, [programs]);

  const markEventsSeen = useCallback(() => {
    const allIds = events.map((e) => e.id);
    setSeenEventIds(allIds);
    try {
      localStorage.setItem('aksara_seen_events_v1', JSON.stringify(allIds));
    } catch {
      // ignore
    }
  }, [events]);

  const markInfosSeen = useCallback(() => {
    const allIds = announcements.map((i) => i.id);
    setSeenInfoIds(allIds);
    try {
      localStorage.setItem('aksara_seen_infos_v1', JSON.stringify(allIds));
    } catch {
      // ignore
    }
  }, [announcements]);

  const markAspirationsSeen = useCallback(() => {
    const allIds = aspirations.map((a) => a.id);
    setSeenAspirationIds(allIds);
    try {
      localStorage.setItem('aksara_seen_aspirations_v1', JSON.stringify(allIds));
    } catch {
      // ignore
    }
  }, [aspirations]);

  const findMemberEntry = useCallback(
    (identifier: string): { id: string; data: Record<string, unknown> } | null => {
      const cleaned = identifier.trim();
      if (!cleaned) return null;
      const lowerClean = cleaned.toLowerCase();
      const noAt = normalizeHandle(cleaned);
      const upperNia = cleaned.toUpperCase();

      for (const [id, data] of Object.entries(rawMembersMap)) {
        const u = normalizeHandle(asStr(data, ['username', 'handle']));
        const nia = asStr(data, ['nia', 'nomorAnggota']).toUpperCase();
        const email = asStr(data, ['email']).toLowerCase();
        if (email === lowerClean || u === noAt || nia === upperNia) {
          return { id, data };
        }
      }
      return null;
    },
    [rawMembersMap]
  );

  // Actions with strict RBAC guards + instant local cache update + RTDB version bump
  const submitAspiration = useCallback(
    async (payload: { message: string; category: string; isAnonymous: boolean; title?: string }) => {
      const newRef = push(ref(rtdb, 'aspirations'));
      const id = newRef.key || `asp_${Date.now()}`;
      const record = {
        id,
        title: payload.title || '',
        message: payload.message.trim(),
        authorName: payload.isAnonymous ? 'Anonim' : profile?.name || 'Siswa',
        isAnonymous: payload.isAnonymous,
        category: payload.category || 'Umum',
        status: 'terkirim',
        likes: 0,
        createdAt: Date.now(),
      };
      await set(newRef, record);
      const nextMap = { ...(isRecord(rawAspirationsRef.current) ? rawAspirationsRef.current : {}), [id]: record };
      rawAspirationsRef.current = nextMap;
      await writeCachedNode('aspirations', nextMap);
      setAspirations(mapAspirations(nextMap));
      await bumpVersionLocalAndRemote('aspirations');
      notify('Aspirasi berhasil dikirim!');
    },
    [bumpVersionLocalAndRemote, notify, profile?.name]
  );

  const currentAccountKey = useMemo(() => {
    const raw = authUser?.uid || profile?.uid || '';
    return raw ? sanitizeRtdbKey(raw) : '';
  }, [authUser?.uid, profile?.uid]);

  const likeAspiration = useCallback(
    async (id: string) => {
      if (!currentAccountKey) {
        notify('Silakan masuk akun terlebih dahulu untuk menyukai aspirasi.', 'info');
        return;
      }
      try {
        const aspRef = ref(rtdb, `aspirations/${id}`);
        const likedBySnap = await get(ref(rtdb, `aspirations/${id}/likedBy`));
        const rawLiked = isRecord(likedBySnap.val()) ? (likedBySnap.val() as Record<string, unknown>) : {};
        const nextLikedBy: Record<string, boolean> = {};
        for (const [k, v] of Object.entries(rawLiked)) {
          if (v) nextLikedBy[k] = true;
        }
        const alreadyLiked = Boolean(nextLikedBy[currentAccountKey]);
        if (alreadyLiked) {
          delete nextLikedBy[currentAccountKey];
        } else {
          nextLikedBy[currentAccountKey] = true;
        }
        const nextCount = Object.keys(nextLikedBy).length;
        await update(aspRef, {
          [`likedBy/${currentAccountKey}`]: alreadyLiked ? null : true,
          likes: nextCount,
        });

        if (isRecord(rawAspirationsRef.current) && isRecord(rawAspirationsRef.current[id])) {
          const nextMap = {
            ...rawAspirationsRef.current,
            [id]: {
              ...(rawAspirationsRef.current[id] as Record<string, unknown>),
              likedBy: nextLikedBy,
              likes: nextCount,
            },
          };
          rawAspirationsRef.current = nextMap;
          await writeCachedNode('aspirations', nextMap);
          setAspirations(mapAspirations(nextMap));
        }
        await bumpVersionLocalAndRemote('aspirations');
      } catch {
        notify('Gagal memperbarui dukungan. Periksa izin akun.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, currentAccountKey, notify, rtdb]
  );

  const addAspirationComment = useCallback(
    async (aspirationId: string, message: string) => {
      if (!currentAccountKey) {
        notify('Silakan masuk akun terlebih dahulu untuk berkomentar.', 'info');
        return;
      }
      const clean = message.trim();
      if (!clean) return;
      try {
        const newRef = push(ref(rtdb, `aspirations/${aspirationId}/comments`));
        const cid = newRef.key || `cmt_${Date.now()}`;
        const safePhoto =
          profile?.photoURL && /^https?:\/\//i.test(profile.photoURL) ? profile.photoURL : '';
        const record = {
          id: cid,
          authorUid: currentAccountKey,
          authorName: profile?.name || (isAdminScope ? 'Admin OSIS' : 'Siswa'),
          authorRole: profile?.role || (isAdminScope ? 'Admin' : 'Anggota'),
          authorPhoto: safePhoto,
          isAdmin: Boolean(isAdminScope || permissions.isAdmin),
          message: clean,
          createdAt: Date.now(),
        };
        await set(newRef, record);

        if (isRecord(rawAspirationsRef.current) && isRecord(rawAspirationsRef.current[aspirationId])) {
          const existingAsp = rawAspirationsRef.current[aspirationId] as Record<string, unknown>;
          const existingComments = isRecord(existingAsp.comments)
            ? { ...(existingAsp.comments as Record<string, unknown>) }
            : {};
          existingComments[cid] = record;
          const nextMap = {
            ...rawAspirationsRef.current,
            [aspirationId]: { ...existingAsp, comments: existingComments },
          };
          rawAspirationsRef.current = nextMap;
          await writeCachedNode('aspirations', nextMap);
          setAspirations(mapAspirations(nextMap));
        }
        await bumpVersionLocalAndRemote('aspirations');
        notify('Komentar berhasil dikirim.');
      } catch {
        notify('Gagal mengirim komentar. Periksa izin akun.', 'error');
      }
    },
    [
      bumpVersionLocalAndRemote,
      currentAccountKey,
      isAdminScope,
      notify,
      permissions.isAdmin,
      profile?.name,
      profile?.photoURL,
      profile?.role,
      rtdb,
    ]
  );

  const deleteAspirationComment = useCallback(
    async (aspirationId: string, commentId: string) => {
      if (!currentAccountKey) return;
      try {
        await remove(ref(rtdb, `aspirations/${aspirationId}/comments/${commentId}`));
        if (isRecord(rawAspirationsRef.current) && isRecord(rawAspirationsRef.current[aspirationId])) {
          const existingAsp = rawAspirationsRef.current[aspirationId] as Record<string, unknown>;
          const existingComments = isRecord(existingAsp.comments)
            ? { ...(existingAsp.comments as Record<string, unknown>) }
            : {};
          delete existingComments[commentId];
          const nextMap = {
            ...rawAspirationsRef.current,
            [aspirationId]: { ...existingAsp, comments: existingComments },
          };
          rawAspirationsRef.current = nextMap;
          await writeCachedNode('aspirations', nextMap);
          setAspirations(mapAspirations(nextMap));
        }
        await bumpVersionLocalAndRemote('aspirations');
        notify('Komentar dihapus.');
      } catch {
        notify('Gagal menghapus komentar.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, currentAccountKey, notify, rtdb]
  );

  const submitQuote = useCallback(
    async (text: string) => {
      const id = `qot_${Date.now()}`;
      const rawPhoto = profile?.photoURL?.includes(',')
        ? profile.photoURL.split(',')[1]
        : '';
      const record = {
        id,
        authorId: profile?.uid || '',
        authorName: profile?.name || 'Anggota OSIS',
        authorKelas:
          profile?.kelas && profile.kelas !== '-' ? profile.kelas : profile?.role || '-',
        authorPhotoBase64: rawPhoto,
        quoteText: text.trim(),
        status: permissions.canModerateQuotes ? 'APPROVED' : 'PENDING',
        createdAt: Date.now(),
      };
      try {
        await set(ref(rtdb, `user_quotes/${id}`), record);
        const nextMap = { ...(isRecord(rawQuotesRef.current) ? rawQuotesRef.current : {}), [id]: record };
        rawQuotesRef.current = nextMap;
        await writeCachedNode('userQuotes', nextMap);
        setRawQuotes(mapQuotes(nextMap));
        await bumpVersionLocalAndRemote('userQuotes');
        notify(
          permissions.canModerateQuotes
            ? 'Kutipan semangat langsung ditampilkan!'
            : 'Kutipan terkirim! Akan tampil setelah di-ACC Admin.'
        );
      } catch {
        notify('Gagal mengirim kutipan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canModerateQuotes, profile]
  );

  const approveQuote = useCallback(
    async (id: string) => {
      if (!permissions.canModerateQuotes) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat meng-ACC kutipan.', 'error');
        return;
      }
      try {
        await update(ref(rtdb, `user_quotes/${id}`), { status: 'APPROVED' });
        if (isRecord(rawQuotesRef.current) && isRecord(rawQuotesRef.current[id])) {
          const nextMap = {
            ...rawQuotesRef.current,
            [id]: { ...(rawQuotesRef.current[id] as Record<string, unknown>), status: 'APPROVED' },
          };
          rawQuotesRef.current = nextMap;
          await writeCachedNode('userQuotes', nextMap);
          setRawQuotes(mapQuotes(nextMap));
        }
        await bumpVersionLocalAndRemote('userQuotes');
        notify('Kutipan berhasil di-ACC dan langsung tampil!');
      } catch {
        notify('Gagal meng-ACC kutipan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canModerateQuotes]
  );

  const deleteQuote = useCallback(
    async (id: string) => {
      if (!permissions.canModerateQuotes) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus kutipan.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `user_quotes/${id}`));
        if (isRecord(rawQuotesRef.current)) {
          const nextMap = { ...rawQuotesRef.current };
          delete nextMap[id];
          rawQuotesRef.current = nextMap;
          await writeCachedNode('userQuotes', nextMap);
          setRawQuotes(mapQuotes(nextMap));
        }
        await bumpVersionLocalAndRemote('userQuotes');
        notify('Kutipan dihapus.');
      } catch {
        notify('Gagal menghapus kutipan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canModerateQuotes]
  );

  const createEvent = useCallback(
    async (payload: {
      title: string;
      description: string;
      startDate: string;
      endDate?: string;
      location: string;
      sekbid: string;
      status?: AksaraEvent['status'];
      bannerId?: string;
      bannerBase64?: string;
    }) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat membuat event.', 'error');
        return;
      }
      const newRef = push(ref(rtdb, 'events'));
      const id = newRef.key || `evt_${Date.now()}`;
      const record: Record<string, unknown> = {
        id,
        title: payload.title.trim(),
        description: payload.description.trim(),
        startDate: payload.startDate,
        endDate: payload.endDate || payload.startDate,
        location: payload.location.trim(),
        sekbid: payload.sekbid.trim(),
        status: payload.status || 'akan_datang',
        committeeCount: 0,
        committeeMembers: [],
        createdAt: Date.now(),
        createdBy: profile?.name || 'Admin OSIS',
      };
      if (payload.bannerId) record.bannerId = payload.bannerId;
      if (payload.bannerBase64) record.bannerBase64 = payload.bannerBase64;
      try {
        await set(newRef, record);
        const nextMap = { ...(isRecord(rawEventsRef.current) ? rawEventsRef.current : {}), [id]: record };
        rawEventsRef.current = nextMap;
        await writeCachedNode('events', nextMap);
        setEvents(mapEvents(nextMap));
        await bumpVersionLocalAndRemote('events');
        notify('Event OSIS berhasil disimpan!');
      } catch {
        notify('Gagal membuat event. Periksa izin akun.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageEvents, profile?.name]
  );

  const updateEvent = useCallback(
    async (
      id: string,
      payload: {
        title: string;
        description: string;
        startDate: string;
        endDate?: string;
        location: string;
        sekbid: string;
        status?: AksaraEvent['status'];
        bannerId?: string;
        bannerBase64?: string;
      }
    ) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengedit event.', 'error');
        return;
      }
      try {
        const patch: Record<string, unknown> = {
          title: payload.title.trim(),
          description: payload.description.trim(),
          startDate: payload.startDate,
          location: payload.location.trim(),
          sekbid: payload.sekbid.trim(),
          updatedAt: Date.now(),
        };
        if (payload.endDate !== undefined) patch.endDate = payload.endDate;
        if (payload.status) patch.status = payload.status;
        if (payload.bannerId !== undefined) patch.bannerId = payload.bannerId;
        if (payload.bannerBase64 !== undefined) patch.bannerBase64 = payload.bannerBase64;
        await update(ref(rtdb, `events/${id}`), patch);
        if (isRecord(rawEventsRef.current) && isRecord(rawEventsRef.current[id])) {
          const nextMap = {
            ...rawEventsRef.current,
            [id]: { ...(rawEventsRef.current[id] as Record<string, unknown>), ...patch },
          };
          rawEventsRef.current = nextMap;
          await writeCachedNode('events', nextMap);
          setEvents(mapEvents(nextMap));
        }
        await bumpVersionLocalAndRemote('events');
        notify('Event OSIS berhasil diperbarui!');
      } catch {
        notify('Gagal memperbarui event.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageEvents]
  );

  // Separate Calendar Schedule CRUD (v1) — NEVER modifies `events`!
  const createCalendarSchedule = useCallback(
    async (payload: {
      title: string;
      description: string;
      date: string;
      endDate?: string;
      category?: string;
      color?: AksaraCalendarSchedule['color'];
    }) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menambah jadwal kalender.', 'error');
        return;
      }
      const newRef = push(ref(rtdb, 'calendar_schedules'));
      const id = newRef.key || `cal_${Date.now()}`;
      const record: Record<string, unknown> = {
        id,
        title: payload.title.trim(),
        description: (payload.description || '').trim(),
        date: payload.date,
        endDate: payload.endDate || payload.date,
        category: (payload.category || 'Jadwal OSIS').trim(),
        color: payload.color || 'violet',
        createdAt: Date.now(),
        createdBy: profile?.name || 'Admin OSIS',
      };
      try {
        await set(newRef, record);
        notify('Jadwal kalender tersimpan (tidak masuk ke Event).');
      } catch {
        notify('Gagal menyimpan jadwal kalender.', 'error');
      }
    },
    [notify, permissions.canManageEvents, profile?.name]
  );

  const updateCalendarSchedule = useCallback(
    async (
      id: string,
      payload: {
        title: string;
        description: string;
        date: string;
        endDate?: string;
        category?: string;
        color?: AksaraCalendarSchedule['color'];
      }
    ) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengubah jadwal kalender.', 'error');
        return;
      }
      try {
        await update(ref(rtdb, `calendar_schedules/${id}`), {
          title: payload.title.trim(),
          description: (payload.description || '').trim(),
          date: payload.date,
          endDate: payload.endDate || payload.date,
          category: (payload.category || 'Jadwal OSIS').trim(),
          color: payload.color || 'violet',
          updatedAt: Date.now(),
        });
        notify('Jadwal kalender diperbarui.');
      } catch {
        notify('Gagal memperbarui jadwal kalender.', 'error');
      }
    },
    [notify, permissions.canManageEvents]
  );

  const deleteCalendarSchedule = useCallback(
    async (id: string) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus jadwal kalender.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `calendar_schedules/${id}`));
        notify('Jadwal kalender dihapus.');
      } catch {
        notify('Gagal menghapus jadwal kalender.', 'error');
      }
    },
    [notify, permissions.canManageEvents]
  );

  // QR Barcode Attendance Scanner recorder (v1)
  const recordAttendanceByQr = useCallback(
    async (params: {
      eventId: string;
      eventTitle: string;
      qrRaw: string;
    }): Promise<{ ok: boolean; message: string; memberName?: string }> => {
      if (!permissions.canManageEvents) {
        return { ok: false, message: 'Hanya Admin atau pengurus berwenang yang dapat melakukan absensi QR.' };
      }
      const raw = params.qrRaw.trim();
      if (!raw) return { ok: false, message: 'Kode QR tidak boleh kosong.' };

      let parsedNia = '';
      let parsedUid = '';
      let parsedName = '';
      if (raw.startsWith('{')) {
        try {
          const obj = JSON.parse(raw) as Record<string, unknown>;
          if (typeof obj.nia === 'string') parsedNia = obj.nia.trim().toUpperCase();
          if (typeof obj.uid === 'string') parsedUid = obj.uid.trim();
          if (typeof obj.name === 'string') parsedName = obj.name.trim();
        } catch {
          // treat as plain string below
        }
      }

      const rawUpper = raw.toUpperCase();
      const rawLower = raw.toLowerCase();
      const matched = members.find((m) => {
        const mNia = (m.nia || '').trim().toUpperCase();
        const mUser = (m.username || '').replace(/^@+/, '').toLowerCase();
        if (parsedUid && m.uid === parsedUid) return true;
        if (parsedNia && mNia === parsedNia) return true;
        if (mNia && mNia !== '-' && mNia === rawUpper) return true;
        if (mUser && mUser === rawLower.replace(/^@+/, '')) return true;
        if (m.uid === raw) return true;
        if (parsedName && m.name.trim().toLowerCase() === parsedName.toLowerCase()) return true;
        return false;
      });

      if (!matched) {
        return { ok: false, message: 'Anggota tidak ditemukan untuk kode QR ini.' };
      }

      const alreadyScanned = attendance.some(
        (a) =>
          a.status === 'hadir' &&
          (a.eventId === params.eventId ||
            a.eventTitle.trim().toLowerCase() === params.eventTitle.trim().toLowerCase()) &&
          ((a.memberId && a.memberId === matched.uid) ||
            (matched.nia !== '-' && a.nia.trim().toUpperCase() === matched.nia.trim().toUpperCase()))
      );
      if (alreadyScanned) {
        return {
          ok: true,
          memberName: matched.name,
          message: `${matched.name} sudah tercatat Hadir di event ini.`,
        };
      }

      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const newRef = push(ref(rtdb, 'attendance'));
      const id = newRef.key || `att_${Date.now()}`;
      const record = {
        id,
        eventId: params.eventId,
        eventTitle: params.eventTitle,
        memberId: matched.uid,
        memberName: matched.name,
        nia: matched.nia || '-',
        date: dateStr,
        time: timeStr,
        status: 'hadir',
        notes: 'Scan QR E-KTA',
        createdAt: Date.now(),
      };
      try {
        await set(newRef, record);
        notify(`Absensi berhasil: ${matched.name} (Hadir)`);
        return { ok: true, memberName: matched.name, message: `${matched.name} berhasil dicatat Hadir.` };
      } catch {
        return { ok: false, message: 'Gagal menyimpan absensi. Coba ulangi.' };
      }
    },
    [attendance, members, notify, permissions.canManageEvents]
  );

  // Admin Console v1 CRUD helpers (strictly Admin only!)
  const createBanner = useCallback(
    async (payload: {
      title: string;
      subtitle?: string;
      tagLabel?: string;
      imageFile?: File | null;
      colorIndex?: number;
    }) => {
      if (!isAdmin) {
        notify('Hanya Admin yang dapat mengelola banner.', 'error');
        return;
      }
      let imageBase64 = '';
      if (payload.imageFile) {
        imageBase64 = await compressImageToRawBase64(payload.imageFile, 960, 0.8);
      }
      const id = `bnr_${Date.now().toString(36)}`;
      const record = {
        id,
        title: payload.title.trim(),
        subtitle: (payload.subtitle || '').trim(),
        tagLabel: (payload.tagLabel || 'KABINET AKSARA').trim().toUpperCase(),
        imageBase64,
        colorIndex: payload.colorIndex ?? 0,
        orderIndex: banners.length + 1,
        createdAt: Date.now(),
      };
      try {
        await set(ref(rtdb, `banners/${id}`), record);
        const nextMap = { ...(isRecord(rawBannersRef.current) ? rawBannersRef.current : {}), [id]: record };
        rawBannersRef.current = nextMap;
        await writeCachedNode('banners', nextMap);
        setBanners(mapBanners(nextMap));
        await bumpVersionLocalAndRemote('banners');
        notify('Slide banner berhasil ditambahkan!');
      } catch {
        notify('Gagal menambah banner.', 'error');
      }
    },
    [banners.length, bumpVersionLocalAndRemote, isAdmin, notify]
  );

  const updateBanner = useCallback(
    async (
      id: string,
      payload: { title: string; subtitle?: string; tagLabel?: string; imageFile?: File | null }
    ) => {
      if (!isAdmin) {
        notify('Hanya Admin yang dapat mengelola banner.', 'error');
        return;
      }
      const patch: Record<string, unknown> = {
        title: payload.title.trim(),
        subtitle: (payload.subtitle || '').trim(),
        tagLabel: (payload.tagLabel || 'KABINET AKSARA').trim().toUpperCase(),
      };
      if (payload.imageFile) {
        patch.imageBase64 = await compressImageToRawBase64(payload.imageFile, 960, 0.8);
      }
      try {
        await update(ref(rtdb, `banners/${id}`), patch);
        if (isRecord(rawBannersRef.current) && isRecord(rawBannersRef.current[id])) {
          const nextMap = {
            ...rawBannersRef.current,
            [id]: { ...(rawBannersRef.current[id] as Record<string, unknown>), ...patch },
          };
          rawBannersRef.current = nextMap;
          await writeCachedNode('banners', nextMap);
          setBanners(mapBanners(nextMap));
        }
        await bumpVersionLocalAndRemote('banners');
        notify('Slide banner diperbarui!');
      } catch {
        notify('Gagal memperbarui banner.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, isAdmin, notify]
  );

  const deleteBanner = useCallback(
    async (id: string) => {
      if (!isAdmin) {
        notify('Hanya Admin yang dapat menghapus banner.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `banners/${id}`));
        if (isRecord(rawBannersRef.current)) {
          const nextMap = { ...rawBannersRef.current };
          delete nextMap[id];
          rawBannersRef.current = nextMap;
          await writeCachedNode('banners', nextMap);
          setBanners(mapBanners(nextMap));
        }
        await bumpVersionLocalAndRemote('banners');
        notify('Slide banner dihapus.');
      } catch {
        notify('Gagal menghapus banner.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, isAdmin, notify]
  );

  const saveOrgConfig = useCallback(
    async (payload: { pembinaName: string; pembinaTitle: string; period?: string }) => {
      if (!isAdmin) {
        notify('Hanya Admin yang dapat mengubah konfigurasi struktur.', 'error');
        return;
      }
      const patch = {
        pembinaName: payload.pembinaName.trim(),
        pembinaTitle: payload.pembinaTitle.trim() || 'Pembina OSIS',
        period: (payload.period || DEFAULT_APP_CONFIG.cabinetPeriod).trim(),
        updatedAt: Date.now(),
      };
      try {
        await update(ref(rtdb, 'settings/orgConfig'), patch);
        await writeCachedNode('orgConfig', patch);
        setSettings((prev) => ({ ...prev, orgConfig: patch }));
        await bumpVersionLocalAndRemote('orgConfig');
        notify('Pembina & periode kabinet disimpan!');
      } catch {
        notify('Gagal menyimpan konfigurasi struktur.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, isAdmin, notify]
  );

  const createDivision = useCallback(
    async (payload: { name: string; description?: string }) => {
      if (!isAdmin) {
        notify('Hanya Admin yang dapat menambah seksi bidang.', 'error');
        return;
      }
      const id = `div_${Date.now().toString(36)}`;
      const record = {
        id,
        name: payload.name.trim(),
        description: (payload.description || '').trim(),
        orderIndex: divisions.length + 1,
        createdAt: Date.now(),
      };
      try {
        await set(ref(rtdb, `divisions/${id}`), record);
        const nextMap = { ...(isRecord(rawDivisionsRef.current) ? rawDivisionsRef.current : {}), [id]: record };
        rawDivisionsRef.current = nextMap;
        await writeCachedNode('divisions', nextMap);
        setDivisions(mapDivisions(nextMap));
        await bumpVersionLocalAndRemote('divisions');
        notify('Seksi bidang ditambahkan!');
      } catch {
        notify('Gagal menambah seksi bidang.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, divisions.length, isAdmin, notify]
  );

  const updateDivision = useCallback(
    async (id: string, payload: { name: string; description?: string }) => {
      if (!isAdmin) return;
      const patch = { name: payload.name.trim(), description: (payload.description || '').trim() };
      try {
        await update(ref(rtdb, `divisions/${id}`), patch);
        if (isRecord(rawDivisionsRef.current) && isRecord(rawDivisionsRef.current[id])) {
          const nextMap = {
            ...rawDivisionsRef.current,
            [id]: { ...(rawDivisionsRef.current[id] as Record<string, unknown>), ...patch },
          };
          rawDivisionsRef.current = nextMap;
          await writeCachedNode('divisions', nextMap);
          setDivisions(mapDivisions(nextMap));
        }
        await bumpVersionLocalAndRemote('divisions');
        notify('Seksi bidang diperbarui!');
      } catch {
        notify('Gagal memperbarui seksi bidang.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, isAdmin, notify]
  );

  const deleteDivision = useCallback(
    async (id: string) => {
      if (!isAdmin) return;
      try {
        await remove(ref(rtdb, `divisions/${id}`));
        if (isRecord(rawDivisionsRef.current)) {
          const nextMap = { ...rawDivisionsRef.current };
          delete nextMap[id];
          rawDivisionsRef.current = nextMap;
          await writeCachedNode('divisions', nextMap);
          setDivisions(mapDivisions(nextMap));
        }
        await bumpVersionLocalAndRemote('divisions');
        notify('Seksi bidang dihapus.');
      } catch {
        notify('Gagal menghapus seksi bidang.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, isAdmin, notify]
  );

  const updateMemberRoleAndPosition = useCallback(
    async (
      uid: string,
      payload: { jabatan: string; role: string; sekbid: string; statusAktif: string }
    ) => {
      if (!isAdmin) {
        notify('Hanya Admin yang dapat mengubah posisi & hak akses anggota.', 'error');
        return;
      }
      const patch = {
        jabatan: payload.jabatan.trim(),
        role: payload.role.trim().toUpperCase(),
        sekbid: payload.sekbid.trim() || '-',
        statusAktif: payload.statusAktif.trim().toUpperCase() || 'AKTIF',
      };
      try {
        await update(ref(rtdb, `members/${uid}`), patch);
        if (isRecord(rawMembersRef.current) && isRecord(rawMembersRef.current[uid])) {
          const nextMap: RawMap = {
            ...rawMembersRef.current,
            [uid]: { ...rawMembersRef.current[uid], ...patch },
          };
          rawMembersRef.current = nextMap;
          await writeCachedNode('members', nextMap);
          setRawMembersMap(nextMap);
        }
        await bumpVersionLocalAndRemote('members');
        notify('Jabatan & hak akses anggota diperbarui!');
      } catch {
        notify('Gagal memperbarui anggota.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, isAdmin, notify]
  );

  const regenerateRegistrationCode = useCallback(async () => {
    if (!isAdmin) {
      notify('Hanya Admin yang dapat memperbarui kode pendaftaran.', 'error');
      return;
    }
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 4; i++) {
      suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    const code = `AKS-${suffix}`;
    const patch = { code, updatedAt: Date.now() };
    try {
      await set(ref(rtdb, 'settings/registrationCode'), patch);
      regCodeRef.current = code;
      setRegCodeDisplay(code);
      await writeCachedNode('regCode', patch);
      setSettings((prev) => ({ ...prev, registrationCode: { updatedAt: patch.updatedAt } }));
      await bumpVersionLocalAndRemote('regCode');
      notify(`Kode pendaftaran baru: ${code}`);
    } catch {
      notify('Gagal memperbarui kode pendaftaran.', 'error');
    }
  }, [bumpVersionLocalAndRemote, isAdmin, notify]);

  const saveLoginPopup = useCallback(
    async (payload: {
      enabled: boolean;
      type: AksaraLoginPopup['type'];
      badgeLabel: string;
      title: string;
      highlightDate?: string;
      description: string;
      bannerId?: string;
      bannerFile?: File | null;
      existingBannerBase64?: string;
      actionTarget: AksaraLoginPopup['actionTarget'];
      actionLabel: string;
    }) => {
      if (!isAdmin) {
        notify('Hanya Admin yang dapat mengatur popup masuk user.', 'error');
        return;
      }
      const record: Record<string, unknown> = {
        enabled: Boolean(payload.enabled),
        type: payload.type,
        badgeLabel: payload.badgeLabel.trim() || 'EVENT SPESIAL',
        title: payload.title.trim(),
        highlightDate: (payload.highlightDate || '').trim(),
        description: payload.description.trim(),
        actionTarget: payload.actionTarget,
        actionLabel: payload.actionLabel.trim() || 'Lihat Event',
        updatedAt: Date.now(),
      };
      if (payload.bannerId) record.bannerId = payload.bannerId;
      if (payload.bannerFile) {
        record.bannerBase64 = await compressImageToRawBase64(payload.bannerFile, 960, 0.8);
      } else if (payload.existingBannerBase64) {
        record.bannerBase64 = payload.existingBannerBase64;
      }
      try {
        await set(ref(rtdb, 'settings/loginPopup'), record);
        notify('Pengaturan Popup Masuk User disimpan!');
      } catch {
        notify('Gagal menyimpan pengaturan popup.', 'error');
      }
    },
    [isAdmin, notify]
  );

  const publishAppUpdate = useCallback(
    async (payload: {
      title: string;
      message: string;
      targetVersionName: string;
      apkUrl?: string;
    }) => {
      if (!isAdmin) {
        notify('Hanya Admin yang dapat mengirim pembaruan aplikasi.', 'error');
        return;
      }
      const patch: Record<string, unknown> = {
        title: payload.title.trim(),
        message: payload.message.trim(),
        version: payload.targetVersionName.trim(),
        targetVersionName: payload.targetVersionName.trim(),
        targetVersionCode: (settings.appUpdate?.targetVersionCode || 1) + 1,
        apkUrl: normalizeSafeUrl(payload.apkUrl || '') || '',
        publishedAt: Date.now(),
        publishedBy: profile?.name || 'Admin OSIS',
      };
      try {
        await update(ref(rtdb, 'settings/appUpdate'), patch);
        await writeCachedNode('appUpdate', patch);
        setSettings((prev) => ({ ...prev, appUpdate: patch }));
        await bumpVersionLocalAndRemote('appUpdate');
        notify('Pembaruan aplikasi berhasil dipublikasikan!');
      } catch {
        notify('Gagal mempublikasikan pembaruan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, isAdmin, notify, profile?.name, settings.appUpdate?.targetVersionCode]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus event.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `events/${id}`));
        if (isRecord(rawEventsRef.current)) {
          const nextMap = { ...rawEventsRef.current };
          delete nextMap[id];
          rawEventsRef.current = nextMap;
          await writeCachedNode('events', nextMap);
          setEvents(mapEvents(nextMap));
        }
        await bumpVersionLocalAndRemote('events');
        notify('Event dihapus. Rekap absen tetap tersimpan sebagai arsip.');
      } catch {
        notify('Gagal menghapus event.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageEvents]
  );

  /* ---------- Program Kerja (Auto Progress & Monthly Recurring Kas) ---------- */

  const createProgram = useCallback(
    async (payload: {
      title: string;
      sekbid: string;
      pic?: string;
      description?: string;
      isKasRecurring: boolean;
      recurringDays: number[];
      targetDate?: string;
      syncToCalendar?: boolean;
      activities?: Array<{ title: string; date?: string }>;
    }) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menambah program kerja.', 'error');
        return;
      }
      const cleanDays = Array.from(
        new Set(
          (payload.recurringDays || [])
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= 31)
        )
      ).sort((a, b) => a - b);

      const activities: AksaraProgramActivity[] = (payload.activities || [])
        .filter((a) => a.title.trim())
        .map((a, idx) => ({
          id: `act_${Date.now()}_${idx}`,
          title: a.title.trim(),
          done: false,
          date: payload.isKasRecurring ? '' : a.date || '',
        }));

      const progress = calcProgramProgress(activities, 0);
      const targetMillis =
        !payload.isKasRecurring && payload.targetDate
          ? new Date(`${payload.targetDate}T08:00:00`).getTime()
          : 0;
      const targetDateLabel =
        targetMillis && Number.isFinite(targetMillis)
          ? formatShortDateLabel(new Date(targetMillis))
          : '';
      const record: Record<string, unknown> = {
        title: payload.title.trim(),
        sekbid: payload.sekbid.trim() || 'OSIS',
        division: payload.sekbid.trim() || 'OSIS',
        pic: (payload.pic || profile?.name || '-').trim(),
        picName: (payload.pic || profile?.name || '-').trim(),
        description: (payload.description || '').trim(),
        isKasRecurring: payload.isKasRecurring,
        recurringDays: payload.isKasRecurring ? cleanDays : [],
        targetDate: payload.isKasRecurring ? '' : payload.targetDate || '',
        targetMillis: payload.isKasRecurring ? 0 : targetMillis || 0,
        targetDateLabel: payload.isKasRecurring ? '' : targetDateLabel,
        syncToCalendar: payload.syncToCalendar !== false,
        activities,
        progress,
        progressPercent: progress,
        approvalStatus: 'APPROVED',
        status: progress >= 100 && activities.length > 0 ? 'Selesai' : 'Berjalan',
        createdAt: Date.now(),
        submittedById: profile?.uid || 'admin',
        submittedByName: profile?.name || 'Admin OSIS',
        createdBy: profile?.name || 'Admin',
      };
      try {
        const newRef = push(ref(rtdb, 'work_programs'));
        const itemId = newRef.key || `prk_${Date.now()}`;
        const finalRecord = { ...record, id: itemId };
        await set(ref(rtdb, `work_programs/${itemId}`), finalRecord);
        const prevMap = isRecord(rawProgramsRef.current) ? rawProgramsRef.current : {};
        const nextMap = { ...prevMap, [itemId]: finalRecord };
        rawProgramsRef.current = nextMap;
        await writeCachedNode('workPrograms', nextMap);
        setPrograms(mapPrograms(nextMap));
        await bumpVersionLocalAndRemote('workPrograms');
        notify('Program kerja berhasil ditambahkan dan disinkronkan ke Kalender OSIS!');
      } catch {
        notify('Gagal menambahkan program kerja.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageEvents, profile?.name]
  );

  const updateProgram = useCallback(
    async (
      id: string,
      payload: {
        title: string;
        sekbid: string;
        pic?: string;
        description?: string;
        isKasRecurring: boolean;
        recurringDays: number[];
        targetDate?: string;
        syncToCalendar?: boolean;
      }
    ) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengubah program kerja.', 'error');
        return;
      }
      const cleanDays = Array.from(
        new Set(
          (payload.recurringDays || [])
            .map((n) => Number(n))
            .filter((n) => Number.isInteger(n) && n >= 1 && n <= 31)
        )
      ).sort((a, b) => a - b);

      const targetMillis =
        !payload.isKasRecurring && payload.targetDate
          ? new Date(`${payload.targetDate}T08:00:00`).getTime()
          : 0;
      const targetDateLabel =
        targetMillis && Number.isFinite(targetMillis)
          ? formatShortDateLabel(new Date(targetMillis))
          : '';
      const patch: Record<string, unknown> = {
        title: payload.title.trim(),
        sekbid: payload.sekbid.trim() || 'OSIS',
        division: payload.sekbid.trim() || 'OSIS',
        pic: (payload.pic || '-').trim(),
        picName: (payload.pic || '-').trim(),
        description: (payload.description || '').trim(),
        isKasRecurring: payload.isKasRecurring,
        recurringDays: payload.isKasRecurring ? cleanDays : [],
        targetDate: payload.isKasRecurring ? '' : payload.targetDate || '',
        targetMillis: payload.isKasRecurring ? 0 : targetMillis || 0,
        targetDateLabel: payload.isKasRecurring ? '' : targetDateLabel,
        syncToCalendar: payload.syncToCalendar !== false,
        updatedAt: Date.now(),
      };
      try {
        await update(ref(rtdb, `work_programs/${id}`), patch);
        if (isRecord(rawProgramsRef.current) && isRecord(rawProgramsRef.current[id])) {
          const nextMap = {
            ...rawProgramsRef.current,
            [id]: { ...(rawProgramsRef.current[id] as Record<string, unknown>), ...patch },
          };
          rawProgramsRef.current = nextMap;
          await writeCachedNode('workPrograms', nextMap);
          setPrograms(mapPrograms(nextMap));
        }
        await bumpVersionLocalAndRemote('workPrograms');
        notify('Program kerja berhasil diperbarui!');
      } catch {
        notify('Gagal memperbarui program kerja.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageEvents]
  );

  const deleteProgram = useCallback(
    async (id: string) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus program kerja.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `work_programs/${id}`));
        if (isRecord(rawProgramsRef.current)) {
          const nextMap = { ...rawProgramsRef.current };
          delete nextMap[id];
          rawProgramsRef.current = nextMap;
          await writeCachedNode('workPrograms', nextMap);
          setPrograms(mapPrograms(nextMap));
        }
        await bumpVersionLocalAndRemote('workPrograms');
        notify('Program kerja dihapus.');
      } catch {
        notify('Gagal menghapus program kerja.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageEvents]
  );

  const persistProgramActivities = useCallback(
    async (programId: string, nextActivities: AksaraProgramActivity[], message: string) => {
      const sanitizedActivities = nextActivities.map((act) => {
        const clean: Record<string, unknown> = {
          id: act.id,
          title: act.title.trim(),
          done: Boolean(act.done),
          date: act.date || '',
        };
        if (typeof act.doneAt === 'number' && Number.isFinite(act.doneAt) && act.doneAt > 0) {
          clean.doneAt = act.doneAt;
        }
        return clean;
      });
      const progress = calcProgramProgress(nextActivities, 0);
      const patch = {
        activities: sanitizedActivities,
        progress,
        progressPercent: progress,
        status: nextActivities.length > 0 && progress >= 100 ? 'Selesai' : 'Berjalan',
        updatedAt: Date.now(),
      };
      await update(ref(rtdb, `work_programs/${programId}`), patch);
      if (isRecord(rawProgramsRef.current) && isRecord(rawProgramsRef.current[programId])) {
        const nextMap = {
          ...rawProgramsRef.current,
          [programId]: { ...(rawProgramsRef.current[programId] as Record<string, unknown>), ...patch },
        };
        rawProgramsRef.current = nextMap;
        await writeCachedNode('workPrograms', nextMap);
        setPrograms(mapPrograms(nextMap));
      }
      await bumpVersionLocalAndRemote('workPrograms');
      notify(message);
    },
    [bumpVersionLocalAndRemote, notify]
  );

  const toggleProgramActivity = useCallback(
    async (programId: string, activityId: string) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengubah status kegiatan.', 'error');
        return;
      }
      const target = programs.find((p) => p.id === programId);
      if (!target) return;
      const nextActivities: AksaraProgramActivity[] = (target.activities || []).map((act) => {
        if (act.id !== activityId) return act;
        const nextDone = !act.done;
        if (nextDone) {
          return { id: act.id, title: act.title, done: true, date: act.date || '', doneAt: Date.now() };
        }
        return { id: act.id, title: act.title, done: false, date: act.date || '' };
      });
      const pct = calcProgramProgress(nextActivities, 0);
      try {
        await persistProgramActivities(
          programId,
          nextActivities,
          `Status kegiatan diperbarui • Progres otomatis ${pct}%`
        );
      } catch {
        notify('Gagal memperbarui status kegiatan.', 'error');
      }
    },
    [permissions.canManageEvents, persistProgramActivities, programs, notify]
  );

  const addProgramActivity = useCallback(
    async (programId: string, title: string, date?: string) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menambah kegiatan.', 'error');
        return;
      }
      if (!title.trim()) return;
      const target = programs.find((p) => p.id === programId);
      if (!target) return;
      const nextActivities: AksaraProgramActivity[] = [
        ...(target.activities || []),
        {
          id: `act_${Date.now()}`,
          title: title.trim(),
          done: false,
          date: target.isKasRecurring ? '' : date || '',
        },
      ];
      try {
        await persistProgramActivities(
          programId,
          nextActivities,
          'Kegiatan baru ditambahkan ke program kerja.'
        );
      } catch {
        notify('Gagal menambah kegiatan.', 'error');
      }
    },
    [permissions.canManageEvents, persistProgramActivities, programs, notify]
  );

  const removeProgramActivity = useCallback(
    async (programId: string, activityId: string) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus kegiatan.', 'error');
        return;
      }
      const target = programs.find((p) => p.id === programId);
      if (!target) return;
      const nextActivities = (target.activities || []).filter((a) => a.id !== activityId);
      try {
        await persistProgramActivities(
          programId,
          nextActivities,
          'Kegiatan dihapus dari program kerja.'
        );
      } catch {
        notify('Gagal menghapus kegiatan.', 'error');
      }
    },
    [permissions.canManageEvents, persistProgramActivities, programs, notify]
  );

  /* ---------- Floating & Beranda Quick Links (Admin Only) ---------- */

  const createFloatingLink = useCallback(
    async (payload: {
      title: string;
      url: string;
      color: FloatingLinkColor;
      icon: FloatingLinkIcon;
      placement: FloatingLinkPlacement;
      active?: boolean;
    }) => {
      if (!permissions.isAdmin) {
        notify('Hanya Admin yang dapat menambahkan tombol tautan.', 'error');
        return;
      }
      const safeUrl = normalizeSafeUrl(payload.url);
      if (!safeUrl) {
        notify('URL tautan tidak valid. Gunakan link http:// atau https://.', 'error');
        return;
      }
      const record: Record<string, unknown> = {
        title: payload.title.trim(),
        url: safeUrl,
        color: payload.color,
        icon: payload.icon,
        placement: payload.placement,
        active: payload.active !== false,
        order: floatingLinks.length,
        createdAt: Date.now(),
      };
      try {
        const newRef = push(ref(rtdb, 'floatingLinks'));
        await set(newRef, record);
        if (newRef.key) {
          const prevMap = isRecord(rawFloatingLinksRef.current) ? rawFloatingLinksRef.current : {};
          const nextMap = { ...prevMap, [newRef.key]: record };
          rawFloatingLinksRef.current = nextMap;
          await writeCachedNode('floatingLinks', nextMap);
          setFloatingLinks(mapFloatingLinks(nextMap));
        }
        await bumpVersionLocalAndRemote('floatingLinks');
        notify('Tombol tautan berhasil ditambahkan!');
      } catch {
        notify('Gagal menambahkan tombol tautan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, floatingLinks.length, notify, permissions.isAdmin]
  );

  const updateFloatingLink = useCallback(
    async (
      id: string,
      payload: Partial<{
        title: string;
        url: string;
        color: FloatingLinkColor;
        icon: FloatingLinkIcon;
        placement: FloatingLinkPlacement;
        active: boolean;
      }>
    ) => {
      if (!permissions.isAdmin) {
        notify('Hanya Admin yang dapat mengubah tombol tautan.', 'error');
        return;
      }
      const patch: Record<string, unknown> = { updatedAt: Date.now() };
      if (payload.title !== undefined) patch.title = payload.title.trim();
      if (payload.url !== undefined) {
        const safeUrl = normalizeSafeUrl(payload.url);
        if (!safeUrl) {
          notify('URL tautan tidak valid. Gunakan link http:// atau https://.', 'error');
          return;
        }
        patch.url = safeUrl;
      }
      if (payload.color !== undefined) patch.color = payload.color;
      if (payload.icon !== undefined) patch.icon = payload.icon;
      if (payload.placement !== undefined) patch.placement = payload.placement;
      if (payload.active !== undefined) patch.active = payload.active;

      try {
        await update(ref(rtdb, `floatingLinks/${id}`), patch);
        if (isRecord(rawFloatingLinksRef.current) && isRecord(rawFloatingLinksRef.current[id])) {
          const nextMap = {
            ...rawFloatingLinksRef.current,
            [id]: { ...(rawFloatingLinksRef.current[id] as Record<string, unknown>), ...patch },
          };
          rawFloatingLinksRef.current = nextMap;
          await writeCachedNode('floatingLinks', nextMap);
          setFloatingLinks(mapFloatingLinks(nextMap));
        }
        await bumpVersionLocalAndRemote('floatingLinks');
        notify('Tombol tautan diperbarui!');
      } catch {
        notify('Gagal memperbarui tombol tautan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.isAdmin]
  );

  const deleteFloatingLink = useCallback(
    async (id: string) => {
      if (!permissions.isAdmin) {
        notify('Hanya Admin yang dapat menghapus tombol tautan.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `floatingLinks/${id}`));
        if (isRecord(rawFloatingLinksRef.current)) {
          const nextMap = { ...rawFloatingLinksRef.current };
          delete nextMap[id];
          rawFloatingLinksRef.current = nextMap;
          await writeCachedNode('floatingLinks', nextMap);
          setFloatingLinks(mapFloatingLinks(nextMap));
        }
        await bumpVersionLocalAndRemote('floatingLinks');
        notify('Tombol tautan dihapus.');
      } catch {
        notify('Gagal menghapus tombol tautan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.isAdmin]
  );

  const joinEventCommittee = useCallback(
    async (eventId: string) => {
      if (!profile) return;
      try {
        const snap = await get(ref(rtdb, `events/${eventId}`));
        const d = snap.val();
        if (!isRecord(d)) return;
        const current = Array.isArray(d.committeeMembers)
          ? (d.committeeMembers as string[])
          : isRecord(d.committeeMembers)
            ? (Object.values(d.committeeMembers) as string[])
            : [];
        const currentNias = Array.isArray(d.committeeNias)
          ? (d.committeeNias as string[])
          : isRecord(d.committeeNias)
            ? (Object.values(d.committeeNias) as string[])
            : [];
        const myNia = (profile.nia || '').trim().toUpperCase();
        const alreadyJoined =
          current.includes(profile.name) ||
          (myNia && myNia !== '-' && currentNias.includes(myNia));
        if (alreadyJoined) {
          notify('Anda sudah tergabung di kepanitiaan event ini.', 'info');
          return;
        }
        const updated = [...current, profile.name];
        const updatedNias =
          myNia && myNia !== '-' && !currentNias.includes(myNia)
            ? [...currentNias, myNia]
            : currentNias;
        const patch: Record<string, unknown> = {
          committeeMembers: updated,
          committeeNias: updatedNias,
          committeeCount: updated.length,
          jumlahPanitia: updated.length,
          updatedAt: Date.now(),
        };
        await update(ref(rtdb, `events/${eventId}`), patch);
        if (isRecord(rawEventsRef.current) && isRecord(rawEventsRef.current[eventId])) {
          const nextMap = {
            ...rawEventsRef.current,
            [eventId]: {
              ...(rawEventsRef.current[eventId] as Record<string, unknown>),
              ...patch,
            },
          };
          rawEventsRef.current = nextMap;
          await writeCachedNode('events', nextMap);
          setEvents(mapEvents(nextMap));
        }
        await bumpVersionLocalAndRemote('events');
        notify('Anda berhasil bergabung sebagai panitia! QR E-KTA Anda siap di-scan.');
      } catch {
        notify('Gagal bergabung ke kepanitiaan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, profile, rtdb]
  );

  const leaveEventCommittee = useCallback(
    async (eventId: string) => {
      if (!profile) return;
      try {
        const snap = await get(ref(rtdb, `events/${eventId}`));
        const d = snap.val();
        if (!isRecord(d)) return;
        const current = Array.isArray(d.committeeMembers)
          ? (d.committeeMembers as string[])
          : isRecord(d.committeeMembers)
            ? (Object.values(d.committeeMembers) as string[])
            : [];
        const currentNias = Array.isArray(d.committeeNias)
          ? (d.committeeNias as string[])
          : isRecord(d.committeeNias)
            ? (Object.values(d.committeeNias) as string[])
            : [];
        const myNameLower = profile.name.trim().toLowerCase();
        const myNia = (profile.nia || '').trim().toUpperCase();
        const updated = current.filter((n) => n.trim().toLowerCase() !== myNameLower);
        const updatedNias =
          myNia && myNia !== '-'
            ? currentNias.filter((n) => n.trim().toUpperCase() !== myNia)
            : currentNias;
        const patch: Record<string, unknown> = {
          committeeMembers: updated,
          committeeNias: updatedNias,
          committeeCount: updated.length,
          jumlahPanitia: updated.length,
          updatedAt: Date.now(),
        };
        await update(ref(rtdb, `events/${eventId}`), patch);
        if (isRecord(rawEventsRef.current) && isRecord(rawEventsRef.current[eventId])) {
          const nextMap = {
            ...rawEventsRef.current,
            [eventId]: {
              ...(rawEventsRef.current[eventId] as Record<string, unknown>),
              ...patch,
            },
          };
          rawEventsRef.current = nextMap;
          await writeCachedNode('events', nextMap);
          setEvents(mapEvents(nextMap));
        }
        await bumpVersionLocalAndRemote('events');
        notify('Keikutsertaan panitia berhasil dibatalkan.');
      } catch {
        notify('Gagal membatalkan kepanitiaan.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, profile, rtdb]
  );

  const deleteAttendanceRecord = useCallback(
    async (id: string) => {
      if (!permissions.isAdmin) {
        notify('Hanya Admin yang dapat menghapus data absensi.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `attendance/${id}`));
        if (isRecord(rawAttendanceRef.current)) {
          const nextMap = { ...rawAttendanceRef.current };
          delete nextMap[id];
          rawAttendanceRef.current = nextMap;
          await writeCachedNode('attendance', nextMap);
          setAttendance(mapAttendance(nextMap));
        }
        notify('Data absensi anggota dihapus.');
      } catch {
        notify('Gagal menghapus data absensi.', 'error');
      }
    },
    [notify, permissions.isAdmin, rtdb]
  );

  const clearAllAttendance = useCallback(async () => {
    if (!permissions.isAdmin) {
      notify('Hanya Admin yang dapat menghapus seluruh rekap absensi.', 'error');
      return;
    }
    try {
      await remove(ref(rtdb, 'attendance'));
      rawAttendanceRef.current = null;
      await writeCachedNode('attendance', null);
      setAttendance([]);
      notify('Seluruh rekap absensi berhasil dihapus.');
    } catch {
      notify('Gagal menghapus seluruh rekap absensi.', 'error');
    }
  }, [notify, permissions.isAdmin, rtdb]);

  // Piket Program Kerja CRUD + Strict QR-Only Attendance
  const createPiketSchedule = useCallback(
    async (payload: {
      programId: string;
      programTitle: string;
      sekbid: string;
      frequency: PiketFrequency;
      slotKey: string;
      slotLabel: string;
      memberUids: string[];
      notes?: string;
    }) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengatur jadwal piket.', 'error');
        return;
      }
      const memberRefs: AksaraPiketMemberRef[] = payload.memberUids
        .map((uid) => members.find((m) => m.uid === uid))
        .filter((m): m is MemberProfile => Boolean(m))
        .map((m) => ({
          uid: m.uid,
          name: m.name,
          nia: m.nia || '-',
          role: m.role || '',
          photoURL: m.photoURL && m.photoURL.startsWith('http') ? m.photoURL : '',
        }));
      const newRef = push(ref(rtdb, 'piket_schedules'));
      const id = newRef.key || `pkt_${Date.now()}`;
      const record = {
        id,
        programId: payload.programId,
        programTitle: payload.programTitle,
        sekbid: payload.sekbid,
        frequency: payload.frequency,
        slotKey: payload.slotKey,
        slotLabel: payload.slotLabel,
        memberUids: payload.memberUids,
        members: memberRefs,
        notes: payload.notes || '',
        active: true,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        createdBy: profile?.name || 'Admin',
      };
      try {
        await set(newRef, record);
        const nextMap = {
          ...(isRecord(rawPiketSchedulesRef.current) ? rawPiketSchedulesRef.current : {}),
          [id]: record,
        };
        rawPiketSchedulesRef.current = nextMap;
        setPiketSchedules(mapPiketSchedules(nextMap));
        notify(`Jadwal piket ${payload.slotLabel} berhasil disimpan.`);
      } catch {
        notify('Gagal menyimpan jadwal piket.', 'error');
      }
    },
    [members, notify, permissions.canManageEvents, profile?.name, rtdb]
  );

  const updatePiketSchedule = useCallback(
    async (
      id: string,
      payload: {
        programId: string;
        programTitle: string;
        sekbid: string;
        frequency: PiketFrequency;
        slotKey: string;
        slotLabel: string;
        memberUids: string[];
        notes?: string;
      }
    ) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengubah jadwal piket.', 'error');
        return;
      }
      const memberRefs: AksaraPiketMemberRef[] = payload.memberUids
        .map((uid) => members.find((m) => m.uid === uid))
        .filter((m): m is MemberProfile => Boolean(m))
        .map((m) => ({
          uid: m.uid,
          name: m.name,
          nia: m.nia || '-',
          role: m.role || '',
          photoURL: m.photoURL && m.photoURL.startsWith('http') ? m.photoURL : '',
        }));
      const patch = {
        programId: payload.programId,
        programTitle: payload.programTitle,
        sekbid: payload.sekbid,
        frequency: payload.frequency,
        slotKey: payload.slotKey,
        slotLabel: payload.slotLabel,
        memberUids: payload.memberUids,
        members: memberRefs,
        notes: payload.notes || '',
        updatedAt: Date.now(),
      };
      try {
        await update(ref(rtdb, `piket_schedules/${id}`), patch);
        if (isRecord(rawPiketSchedulesRef.current) && isRecord(rawPiketSchedulesRef.current[id])) {
          const nextMap = {
            ...rawPiketSchedulesRef.current,
            [id]: { ...(rawPiketSchedulesRef.current[id] as Record<string, unknown>), ...patch },
          };
          rawPiketSchedulesRef.current = nextMap;
          setPiketSchedules(mapPiketSchedules(nextMap));
        }
        notify(`Jadwal piket ${payload.slotLabel} berhasil diperbarui.`);
      } catch {
        notify('Gagal memperbarui jadwal piket.', 'error');
      }
    },
    [members, notify, permissions.canManageEvents, rtdb]
  );

  const deletePiketSchedule = useCallback(
    async (id: string) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus jadwal piket.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `piket_schedules/${id}`));
        if (isRecord(rawPiketSchedulesRef.current)) {
          const nextMap = { ...rawPiketSchedulesRef.current };
          delete nextMap[id];
          rawPiketSchedulesRef.current = nextMap;
          setPiketSchedules(mapPiketSchedules(nextMap));
        }
        notify('Jadwal piket berhasil dihapus.');
      } catch {
        notify('Gagal menghapus jadwal piket.', 'error');
      }
    },
    [notify, permissions.canManageEvents, rtdb]
  );

  const recordPiketAttendanceByQr = useCallback(
    async (params: {
      scheduleId: string;
      qrRaw: string;
    }): Promise<{ ok: boolean; message: string; memberName?: string }> => {
      if (!permissions.canManageEvents) {
        return {
          ok: false,
          message: 'Hanya Admin atau pengurus berwenang yang dapat scan QR absensi piket.',
        };
      }
      const schedule = piketSchedules.find((s) => s.id === params.scheduleId);
      if (!schedule) {
        return { ok: false, message: 'Jadwal piket tidak ditemukan.' };
      }
      const raw = params.qrRaw.trim();
      if (!raw) return { ok: false, message: 'Kode QR tidak terbaca.' };

      let parsedNia = '';
      let parsedUid = '';
      let parsedName = '';
      if (raw.startsWith('{')) {
        try {
          const obj = JSON.parse(raw) as Record<string, unknown>;
          if (typeof obj.nia === 'string') parsedNia = obj.nia.trim().toUpperCase();
          if (typeof obj.uid === 'string') parsedUid = obj.uid.trim();
          if (typeof obj.name === 'string') parsedName = obj.name.trim();
        } catch {
          return { ok: false, message: 'Format QR absen tidak valid.' };
        }
      }

      const rawUpper = raw.toUpperCase();
      const matched = members.find((m) => {
        const mNia = (m.nia || '').trim().toUpperCase();
        if (parsedUid && m.uid === parsedUid) return true;
        if (parsedNia && mNia === parsedNia) return true;
        if (mNia && mNia !== '-' && mNia === rawUpper) return true;
        if (m.uid === raw) return true;
        if (parsedName && m.name.trim().toLowerCase() === parsedName.toLowerCase()) return true;
        return false;
      });

      if (!matched) {
        return { ok: false, message: 'QR tidak cocok dengan akun anggota resmi AKSARA.' };
      }

      // Strictly enforce member is scheduled on THIS piket slot!
      const isAssigned = schedule.members.some(
        (m) =>
          m.uid === matched.uid ||
          (matched.nia &&
            matched.nia !== '-' &&
            m.nia.trim().toUpperCase() === matched.nia.trim().toUpperCase())
      );
      if (!isAssigned) {
        return {
          ok: false,
          message: `${matched.name} tidak terdaftar pada jadwal piket ${schedule.slotLabel} (${schedule.programTitle}).`,
        };
      }

      const now = new Date();
      const dateStr = getTodayIsoDate(now);
      const todayHoliday = getEffectiveTodayHoliday(piketHolidays, now);
      if (todayHoliday) {
        return {
          ok: false,
          message: `Tidak ada piket hari ini! (${todayHoliday.label})`,
        };
      }
      const alreadyScanned = piketAttendance.some(
        (a) =>
          a.scheduleId === schedule.id &&
          a.date === dateStr &&
          (a.memberUid === matched.uid ||
            (matched.nia &&
              matched.nia !== '-' &&
              a.nia.trim().toUpperCase() === matched.nia.trim().toUpperCase()))
      );
      if (alreadyScanned) {
        return {
          ok: true,
          memberName: matched.name,
          message: `${matched.name} sudah terverifikasi Hadir via QR hari ini.`,
        };
      }

      const timeStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const newRef = push(ref(rtdb, 'piket_attendance'));
      const id = newRef.key || `pkta_${Date.now()}`;
      const record = {
        id,
        scheduleId: schedule.id,
        programId: schedule.programId,
        programTitle: schedule.programTitle,
        frequency: schedule.frequency,
        slotLabel: schedule.slotLabel,
        memberUid: matched.uid,
        memberName: matched.name,
        nia: matched.nia || '-',
        date: dateStr,
        time: timeStr,
        status: 'hadir' as const,
        verifiedByQr: true,
        scannedBy: profile?.name || 'Admin',
        createdAt: Date.now(),
      };
      try {
        await set(newRef, record);
        const nextMap = {
          ...(isRecord(rawPiketAttendanceRef.current) ? rawPiketAttendanceRef.current : {}),
          [id]: record,
        };
        rawPiketAttendanceRef.current = nextMap;
        setPiketAttendance(mapPiketAttendance(nextMap));
        notify(`QR Valid: ${matched.name} tercatat Hadir piket!`);
        return {
          ok: true,
          memberName: matched.name,
          message: `QR Terverifikasi! ${matched.name} tercatat Hadir piket pukul ${timeStr}.`,
        };
      } catch {
        return { ok: false, message: 'Gagal menyimpan absensi piket. Coba ulangi.' };
      }
    },
    [members, notify, permissions.canManageEvents, piketAttendance, piketHolidays, piketSchedules, profile?.name, rtdb]
  );

  const deletePiketAttendance = useCallback(
    async (id: string) => {
      if (!permissions.isAdmin) {
        notify('Hanya Admin yang dapat menghapus riwayat piket.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `piket_attendance/${id}`));
        if (isRecord(rawPiketAttendanceRef.current)) {
          const nextMap = { ...rawPiketAttendanceRef.current };
          delete nextMap[id];
          rawPiketAttendanceRef.current = nextMap;
          setPiketAttendance(mapPiketAttendance(nextMap));
        }
        notify('Riwayat absensi piket dihapus.');
      } catch {
        notify('Gagal menghapus riwayat absensi piket.', 'error');
      }
    },
    [notify, permissions.isAdmin, rtdb]
  );

  const addPiketHoliday = useCallback(
    async (payload: { date: string; label: string }) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengatur tanggal libur piket.', 'error');
        return;
      }
      const date = payload.date.trim().slice(0, 10);
      const label = payload.label.trim() || 'Hari Libur';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        notify('Format tanggal hari libur tidak valid.', 'error');
        return;
      }
      if (date < getTodayIsoDate()) {
        notify('Tanggal hari libur yang sudah lewat tidak dapat ditambahkan.', 'error');
        return;
      }
      const existing = piketHolidays.find((h) => h.date === date);
      const targetId = existing ? existing.id : push(ref(rtdb, 'piket_holidays')).key || `pkth_${Date.now()}`;
      const record = {
        id: targetId,
        date,
        label,
        createdAt: Date.now(),
        createdBy: profile?.name || 'Admin',
      };
      try {
        await set(ref(rtdb, `piket_holidays/${targetId}`), record);
        const nextMap = {
          ...(isRecord(rawPiketHolidaysRef.current) ? rawPiketHolidaysRef.current : {}),
          [targetId]: record,
        };
        rawPiketHolidaysRef.current = nextMap;
        await writeCachedNode('piketHolidays', nextMap);
        setPiketHolidays(mapPiketHolidays(nextMap));
        notify(`Hari libur "${label}" berhasil disimpan.`);
      } catch {
        notify('Gagal menyimpan tanggal libur piket.', 'error');
      }
    },
    [notify, permissions.canManageEvents, piketHolidays, profile?.name, rtdb]
  );

  const deletePiketHoliday = useCallback(
    async (id: string) => {
      if (!permissions.canManageEvents) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus tanggal libur.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `piket_holidays/${id}`));
        if (isRecord(rawPiketHolidaysRef.current)) {
          const nextMap = { ...rawPiketHolidaysRef.current };
          delete nextMap[id];
          rawPiketHolidaysRef.current = nextMap;
          await writeCachedNode('piketHolidays', nextMap);
          setPiketHolidays(mapPiketHolidays(nextMap));
        }
        notify('Tanggal libur piket dihapus.');
      } catch {
        notify('Gagal menghapus tanggal libur piket.', 'error');
      }
    },
    [notify, permissions.canManageEvents, rtdb]
  );

  const createAnnouncement = useCallback(
    async (payload: { title: string; content: string; category: string; isPinned?: boolean }) => {
      if (!permissions.canManageInfo) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat membuat pengumuman.', 'error');
        return;
      }
      const newRef = push(ref(rtdb, 'infos'));
      const id = newRef.key || `inf_${Date.now()}`;
      const now = Date.now();
      const isoDate = new Date(now).toISOString().slice(0, 10);
      const record = {
        id,
        title: payload.title.trim(),
        judul: payload.title.trim(),
        content: payload.content.trim(),
        isi: payload.content.trim(),
        description: payload.content.trim(),
        category: payload.category || 'Pengumuman',
        kategori: payload.category || 'Pengumuman',
        author: profile?.name || 'Admin OSIS',
        authorName: profile?.name || 'Admin OSIS',
        authorRole: profile?.role || 'Pengurus OSIS',
        isPinned: Boolean(payload.isPinned),
        pinned: Boolean(payload.isPinned),
        tanggal: isoDate,
        createdAt: now,
      };
      try {
        await set(newRef, record);
        const nextMap = { ...(isRecord(rawInfosRef.current) ? rawInfosRef.current : {}), [id]: record };
        rawInfosRef.current = nextMap;
        await writeCachedNode('infos', nextMap);
        setAnnouncements(mapInfos(nextMap));
        await bumpVersionLocalAndRemote('infos');
        notify('Pengumuman berhasil dipublikasikan!');
      } catch {
        notify('Gagal memublikasikan pengumuman.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageInfo, profile?.name, profile?.role, rtdb]
  );

  const updateAnnouncement = useCallback(
    async (id: string, payload: { title: string; content: string; category: string; isPinned?: boolean }) => {
      if (!permissions.canManageInfo) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengedit pengumuman.', 'error');
        return;
      }
      try {
        const patch = {
          title: payload.title.trim(),
          judul: payload.title.trim(),
          content: payload.content.trim(),
          isi: payload.content.trim(),
          description: payload.content.trim(),
          category: payload.category || 'Pengumuman',
          kategori: payload.category || 'Pengumuman',
          isPinned: Boolean(payload.isPinned),
          pinned: Boolean(payload.isPinned),
          updatedAt: Date.now(),
        };
        await update(ref(rtdb, `infos/${id}`), patch);
        if (isRecord(rawInfosRef.current) && isRecord(rawInfosRef.current[id])) {
          const nextMap = {
            ...rawInfosRef.current,
            [id]: { ...(rawInfosRef.current[id] as Record<string, unknown>), ...patch },
          };
          rawInfosRef.current = nextMap;
          await writeCachedNode('infos', nextMap);
          setAnnouncements(mapInfos(nextMap));
        }
        await bumpVersionLocalAndRemote('infos');
        notify('Pengumuman berhasil diperbarui!');
      } catch {
        notify('Gagal memperbarui pengumuman.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageInfo]
  );

  const deleteAnnouncement = useCallback(
    async (id: string) => {
      if (!permissions.canManageInfo) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus pengumuman.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `infos/${id}`));
        if (isRecord(rawInfosRef.current)) {
          const nextMap = { ...rawInfosRef.current };
          delete nextMap[id];
          rawInfosRef.current = nextMap;
          await writeCachedNode('infos', nextMap);
          setAnnouncements(mapInfos(nextMap));
        }
        await bumpVersionLocalAndRemote('infos');
        notify('Pengumuman dihapus.');
      } catch {
        notify('Gagal menghapus pengumuman.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageInfo]
  );

  const addKasTransaction = useCallback(
    async (payload: {
      title: string;
      type: 'masuk' | 'keluar';
      amount: number;
      category: string;
      notes?: string;
    }) => {
      if (!permissions.canManageKas) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mencatat kas.', 'error');
        return;
      }
      const id = `kas_${Date.now()}`;
      const record = {
        id,
        title: payload.title.trim(),
        isIncome: payload.type === 'masuk',
        amount: Math.max(0, Math.round(payload.amount)),
        category: payload.category || 'Kas OSIS',
        dateLabel: formatShortDateLabel(),
        picName: profile?.name || 'Bendahara',
        createdAt: Date.now(),
      };
      try {
        await set(ref(rtdb, `cash/${id}`), record);
        const nextMap = { ...(isRecord(rawCashRef.current) ? rawCashRef.current : {}), [id]: record };
        rawCashRef.current = nextMap;
        await writeCachedNode('cash', nextMap);
        setKasTransactions(mapCash(nextMap));
        await bumpVersionLocalAndRemote('cash');
        notify('Transaksi kas berhasil disimpan & tersinkron ke aplikasi!');
      } catch {
        notify('Gagal mencatat kas. Periksa izin akun.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageKas, profile?.name]
  );

  const updateKasTransaction = useCallback(
    async (
      id: string,
      payload: { title: string; type: 'masuk' | 'keluar'; amount: number; category: string }
    ) => {
      if (!permissions.canManageKas) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat mengedit kas.', 'error');
        return;
      }
      try {
        const patch = {
          title: payload.title.trim(),
          isIncome: payload.type === 'masuk',
          amount: Math.max(0, Math.round(payload.amount)),
          category: payload.category || 'Kas OSIS',
          updatedAt: Date.now(),
        };
        await update(ref(rtdb, `cash/${id}`), patch);
        if (isRecord(rawCashRef.current) && isRecord(rawCashRef.current[id])) {
          const nextMap = {
            ...rawCashRef.current,
            [id]: { ...(rawCashRef.current[id] as Record<string, unknown>), ...patch },
          };
          rawCashRef.current = nextMap;
          await writeCachedNode('cash', nextMap);
          setKasTransactions(mapCash(nextMap));
        }
        await bumpVersionLocalAndRemote('cash');
        notify('Transaksi kas berhasil diperbarui!');
      } catch {
        notify('Gagal memperbarui transaksi kas.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageKas]
  );

  const deleteKasTransaction = useCallback(
    async (id: string) => {
      if (!permissions.canManageKas) {
        notify('Hanya Admin atau pengurus yang ditunjuk yang dapat menghapus kas.', 'error');
        return;
      }
      try {
        await remove(ref(rtdb, `cash/${id}`));
        if (isRecord(rawCashRef.current)) {
          const nextMap = { ...rawCashRef.current };
          delete nextMap[id];
          rawCashRef.current = nextMap;
          await writeCachedNode('cash', nextMap);
          setKasTransactions(mapCash(nextMap));
        }
        await bumpVersionLocalAndRemote('cash');
        notify('Transaksi kas dihapus.');
      } catch {
        notify('Gagal menghapus transaksi kas.', 'error');
      }
    },
    [bumpVersionLocalAndRemote, notify, permissions.canManageKas]
  );

  const updateMemberProfile = useCallback(
    async (updates: Partial<MemberProfile>) => {
      if (!profile) return;
      try {
        if (authMatchedMember) {
          const patch: Record<string, unknown> = {};
          if (updates.name !== undefined) patch.fullName = updates.name;
          if (updates.role !== undefined && permissions.isAdmin) patch.jabatan = updates.role;
          if (updates.nip !== undefined) patch.nis = updates.nip;
          if (updates.kelas !== undefined) patch.kelas = updates.kelas;
          if (updates.motto !== undefined) patch.motto = updates.motto;
          if (updates.photoURL !== undefined) {
            patch.photoBase64 = updates.photoURL.includes(',')
              ? updates.photoURL.split(',')[1]
              : updates.photoURL;
          }
          await update(ref(rtdb, `members/${authMatchedMember.uid}`), patch);
          const nextMembers: RawMap = {
            ...rawMembersRef.current,
            [authMatchedMember.uid]: {
              ...(rawMembersRef.current[authMatchedMember.uid] || {}),
              ...patch,
            },
          };
          rawMembersRef.current = nextMembers;
          await writeCachedNode('members', nextMembers);
          setRawMembersMap(nextMembers);
          await bumpVersionLocalAndRemote('members');
        } else if (authUser && isAdmin) {
          const patch: Record<string, unknown> = {};
          if (updates.name !== undefined) patch.displayName = updates.name;
          if (updates.photoURL !== undefined) {
            patch.photoBase64 = updates.photoURL.includes(',')
              ? updates.photoURL.split(',')[1]
              : updates.photoURL;
          }
          await update(ref(rtdb, 'admin_profile'), patch);
          const nextAdminProfile = { ...(rawAdminProfileRef.current || {}), ...patch };
          await writeCachedNode('adminProfile', nextAdminProfile);
          applyNodePayload('adminProfile', nextAdminProfile);
          await bumpVersionLocalAndRemote('adminProfile');
        }

        if (authUser && updates.name) {
          await updateProfile(authUser, { displayName: updates.name }).catch(() => {});
        }
        notify('Profil berhasil diperbarui & sinkron dengan aplikasi!');
      } catch {
        notify('Gagal menyimpan perubahan profil.', 'error');
      }
    },
    [applyNodePayload, authMatchedMember, authUser, bumpVersionLocalAndRemote, isAdmin, notify, permissions.isAdmin, profile]
  );

  const uploadProfilePhoto = useCallback(
    async (file: File) => {
      if (!profile) return null;
      try {
        const rawBase64 = await compressImageToRawBase64(file, 420, 0.78);
        if (authMatchedMember) {
          await update(ref(rtdb, `members/${authMatchedMember.uid}`), {
            photoBase64: rawBase64,
          });
          const nextMembers: RawMap = {
            ...rawMembersRef.current,
            [authMatchedMember.uid]: {
              ...(rawMembersRef.current[authMatchedMember.uid] || {}),
              photoBase64: rawBase64,
            },
          };
          rawMembersRef.current = nextMembers;
          await writeCachedNode('members', nextMembers);
          setRawMembersMap(nextMembers);
          await bumpVersionLocalAndRemote('members');
        } else if (authUser && isAdmin) {
          await update(ref(rtdb, 'admin_profile'), {
            photoBase64: rawBase64,
          });
          const nextAdminProfile = {
            ...(rawAdminProfileRef.current || {}),
            photoBase64: rawBase64,
          };
          await writeCachedNode('adminProfile', nextAdminProfile);
          applyNodePayload('adminProfile', nextAdminProfile);
          await bumpVersionLocalAndRemote('adminProfile');
        }
        notify('Foto profil berhasil diperbarui & sinkron ke aplikasi!');
        return `data:image/jpeg;base64,${rawBase64}`;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memperbarui foto profil.';
        notify(msg, 'error');
        return null;
      }
    },
    [applyNodePayload, authMatchedMember, authUser, bumpVersionLocalAndRemote, isAdmin, notify, profile]
  );

  const loginWithDatabaseAccount = useCallback(
    async (identifier: string, password: string) => {
      const cleaned = identifier.trim();
      if (!cleaned) throw new Error('Masukkan username atau email Anda.');
      if (!password) throw new Error('Masukkan kata sandi Anda.');

      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned);

      if (isEmail) {
        try {
          const cred = await signInWithEmailAndPassword(auth, cleaned.toLowerCase(), password);
          if (!isAdminScope) {
            let memberPool: RawMap = rawMembersRef.current;
            if (Object.keys(memberPool).length === 0) {
              try {
                const snap = await get(ref(rtdb, 'members'));
                const val = sanitizeMembersMap(snap.val());
                memberPool = val;
                rawMembersRef.current = val;
                setRawMembersMap(val);
                setMembersLoaded(true);
              } catch {
                // ignore
              }
            }
            const emailLower = (cred.user.email || cleaned).toLowerCase();
            const hasMemberRecord =
              Boolean(memberPool[cred.user.uid]) ||
              Object.values(memberPool).some(
                (d) => asStr(d, ['email']).toLowerCase() === emailLower
              );
            if (!hasMemberRecord) {
              await signOut(auth).catch(() => {});
              throw new Error('Username atau kata sandi tidak valid.');
            }
          }
          try {
            sessionStorage.removeItem(activeSessionKey);
          } catch {
            // ignore
          }
          setMemberSessionId(null);
          notify(
            isAdminScope
              ? 'Berhasil masuk ke Panel Admin AKSARA!'
              : 'Berhasil masuk ke akun AKSARA!'
          );
          return;
        } catch (authErr) {
          if (
            authErr instanceof Error &&
            authErr.message === 'Username atau kata sandi tidak valid.'
          ) {
            throw authErr;
          }
          const matched = findMemberEntry(cleaned);
          if (matched && typeof matched.data.passwordHash === 'string') {
            const ok = await verifySaltedHash(password, matched.data.passwordHash);
            if (ok) {
              setMemberSessionId(matched.id);
              try {
                sessionStorage.setItem(activeSessionKey, matched.id);
              } catch {
                // ignore
              }
              notify(`Selamat datang, ${asStr(matched.data, ['fullName', 'name'], 'Anggota')}!`);
              return;
            }
          }
          throw authErr;
        }
      }

      const matched = findMemberEntry(cleaned);
      if (matched) {
        const memberEmail = asStr(matched.data, ['email']);
        if (memberEmail) {
          try {
            await signInWithEmailAndPassword(auth, memberEmail.toLowerCase(), password);
            try {
              sessionStorage.removeItem(activeSessionKey);
            } catch {
              // ignore
            }
            setMemberSessionId(null);
            notify(
              isAdminScope
                ? 'Berhasil masuk ke Panel Admin AKSARA!'
                : 'Berhasil masuk ke akun AKSARA!'
            );
            return;
          } catch {
            // Fallback to mobile RTDB salted hash check
          }
        }

        if (typeof matched.data.passwordHash === 'string') {
          const ok = await verifySaltedHash(password, matched.data.passwordHash);
          if (ok) {
            setMemberSessionId(matched.id);
            try {
              sessionStorage.setItem(activeSessionKey, matched.id);
            } catch {
              // ignore
            }
            notify(`Selamat datang, ${asStr(matched.data, ['fullName', 'name'], 'Anggota')}!`);
            return;
          }
        }

        throw new Error('Kata sandi salah. Periksa kembali kata sandi akun Anda.');
      }

      const typedHandle = normalizeHandle(cleaned);
      if (
        (adminMeta && normalizeHandle(adminMeta.username) === typedHandle) ||
        (adminProfile && normalizeHandle(adminProfile.username) === typedHandle)
      ) {
        throw new Error(
          isAdminScope
            ? 'Untuk masuk sebagai Admin, silakan gunakan alamat email Admin yang terdaftar.'
            : 'Username atau kata sandi tidak valid.'
        );
      }

      throw new Error(`Username "${cleaned}" tidak ditemukan.`);
    },
    [activeSessionKey, adminMeta, adminProfile, auth, findMemberEntry, isAdminScope, notify, rtdb]
  );

  const registerEmail = useCallback(
    async (
      email: string,
      password: string,
      name: string,
      extra?: {
        username?: string;
        kelas?: string;
        nia?: string;
        nip?: string;
        role?: string;
        regCode?: string;
      }
    ) => {
      const cleanEmail = email.trim().toLowerCase();
      const rawUsername = normalizeHandle(extra?.username || cleanEmail.split('@')[0]).replace(/\s+/g, '');

      if (!rawUsername) throw new Error('Username wajib diisi.');

      // Registration code is MANDATORY
      const submittedCode = (extra?.regCode || '').trim().toUpperCase();
      if (!submittedCode) {
        throw new Error('Kode Registrasi OSIS wajib diisi. Dapatkan kode dari Admin OSIS.');
      }

      let expectedCode = regCodeRef.current.trim().toUpperCase();
      if (!expectedCode) {
        try {
          const snap = await get(ref(rtdb, 'settings/registrationCode'));
          const val = snap.val();
          if (typeof val === 'string') expectedCode = val.trim().toUpperCase();
          else if (isRecord(val)) expectedCode = asStr(val, ['code', 'value', 'registrationCode']).trim().toUpperCase();
          if (expectedCode) regCodeRef.current = expectedCode;
        } catch {
          // ignore
        }
      }

      if (!expectedCode || submittedCode !== expectedCode) {
        throw new Error('Kode Registrasi OSIS salah atau tidak terdaftar. Pendaftaran gagal.');
      }

      const existing = Object.values(rawMembersMap).some(
        (d) => normalizeHandle(asStr(d, ['username', 'handle'])) === rawUsername
      );
      if (existing) {
        throw new Error(`Username "@${rawUsername}" sudah digunakan. Pilih username lain.`);
      }

      isRegisteringRef.current = true;
      try {
        const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
        await updateProfile(cred.user, { displayName: name.trim() }).catch(() => {});

        const shortId = cred.user.uid.slice(0, 8);
        const memberId = `mbr_${shortId}`;
        const newMember = {
          id: memberId,
          accentIndex: Math.floor(Math.random() * 5),
          createdAt: Date.now(),
          email: cleanEmail,
          fullName: name.trim(),
          jabatan: extra?.role?.trim() || 'Anggota OSIS',
          kelas: extra?.kelas?.trim() || '-',
          motto: '',
          nia: extra?.nia?.trim() || `AKS-26-${String(Math.floor(100 + Math.random() * 899))}`,
          nis: extra?.nip?.trim() || '-',
          periode: DEFAULT_APP_CONFIG.cabinetPeriod,
          photoBase64: '',
          role: 'ANGGOTA',
          sekbid: '-',
          statusAktif: 'AKTIF',
          username: rawUsername,
        };
        await set(ref(rtdb, `members/${memberId}`), newMember);
        const nextMembers: RawMap = { ...rawMembersRef.current, [memberId]: newMember };
        rawMembersRef.current = nextMembers;
        await writeCachedNode('members', nextMembers);
        setRawMembersMap(nextMembers);
        setMembersLoaded(true);
        await bumpVersionLocalAndRemote('members');

        try {
          sessionStorage.removeItem(activeSessionKey);
        } catch {
          // ignore
        }
        setMemberSessionId(null);
        notify('Akun AKSARA berhasil dibuat!');
      } finally {
        isRegisteringRef.current = false;
      }
    },
    [activeSessionKey, auth, bumpVersionLocalAndRemote, notify, rawMembersMap, rtdb]
  );

  const resetPassword = useCallback(
    async (identifier: string) => {
      const cleaned = identifier.trim();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned)) {
        await sendPasswordResetEmail(auth, cleaned.toLowerCase());
        notify('Link reset kata sandi telah dikirim ke email terdaftar.');
        return;
      }
      const matched = findMemberEntry(cleaned);
      const email = matched ? asStr(matched.data, ['email']) : '';
      if (!email) {
        throw new Error('Masukkan alamat email terdaftar untuk menerima link reset kata sandi.');
      }
      await sendPasswordResetEmail(auth, email.toLowerCase());
      notify('Link reset kata sandi telah dikirim ke email terdaftar.');
    },
    [auth, findMemberEntry, notify]
  );

  const logout = useCallback(async () => {
    try {
      await signOut(auth).catch(() => {});
      try {
        sessionStorage.removeItem(activeSessionKey);
        if (isAdminScope) {
          sessionStorage.removeItem('aksara_admin_welcome_seen_v1');
        } else {
          sessionStorage.removeItem('aksara_user_popup_seen_v1');
        }
      } catch {
        // ignore
      }
      setMemberSessionId(null);
      notify(
        isAdminScope
          ? 'Anda telah keluar dari Panel Admin.'
          : 'Anda telah keluar dari akun.'
      );
    } catch {
      notify('Gagal keluar akun.', 'error');
    }
  }, [activeSessionKey, auth, isAdminScope, notify]);

  return {
    authUser,
    isAuthenticated,
    isFirebaseAuthVerified: Boolean(authUser),
    authLoading,
    currentAccountKey,
    permissionDeniedCols,
    profile,
    adminProfile,
    adminRegistrationCode: isAdmin ? regCodeDisplay : '',
    isAdmin,
    permissions,
    appConfig,
    settings,
    metadataVersions,
    divisions,
    events,
    calendarSchedules,
    piketSchedules,
    piketAttendance,
    piketHolidays,
    loginPopup,
    announcements,
    aspirations,
    kasTransactions,
    meetings,
    quotes: approvedQuotes,
    pendingQuotes,
    attendance,
    programs,
    unseenProkerCount,
    unseenEventCount,
    unseenInfoCount,
    unseenAspirationCount,
    markProkersSeen,
    markEventsSeen,
    markInfosSeen,
    markAspirationsSeen,
    floatingLinks,
    members,
    banners,
    kasStats,
    activeEventsCount,
    attendanceStats,
    myAbsenceNotifications,
    favoriteSurahs,
    toggleFavoriteSurah,
    toast,
    clearToast: () => setToast(null),
    notify,
    submitAspiration,
    likeAspiration,
    addAspirationComment,
    deleteAspirationComment,
    submitQuote,
    approveQuote,
    deleteQuote,
    createEvent,
    updateEvent,
    deleteEvent,
    joinEventCommittee,
    leaveEventCommittee,
    deleteAttendanceRecord,
    clearAllAttendance,
    createCalendarSchedule,
    updateCalendarSchedule,
    deleteCalendarSchedule,
    recordAttendanceByQr,
    createPiketSchedule,
    updatePiketSchedule,
    deletePiketSchedule,
    recordPiketAttendanceByQr,
    deletePiketAttendance,
    addPiketHoliday,
    deletePiketHoliday,
    createProgram,
    updateProgram,
    deleteProgram,
    toggleProgramActivity,
    addProgramActivity,
    removeProgramActivity,
    createFloatingLink,
    updateFloatingLink,
    deleteFloatingLink,
    createBanner,
    updateBanner,
    deleteBanner,
    saveOrgConfig,
    createDivision,
    updateDivision,
    deleteDivision,
    updateMemberRoleAndPosition,
    regenerateRegistrationCode,
    saveLoginPopup,
    publishAppUpdate,
    createAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    addKasTransaction,
    updateKasTransaction,
    deleteKasTransaction,
    updateMemberProfile,
    uploadProfilePhoto,
    loginWithDatabaseAccount,
    registerEmail,
    resetPassword,
    logout,
  };
}
