export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return 'Rp ' + safe.toLocaleString('id-ID');
}

export function formatDateID(value?: string | number): string {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatCountdown(targetDate?: string): string | null {
  if (!targetDate) return null;
  const target = new Date(targetDate).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) return 'Dimulai / Selesai';
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  if (days > 0) return `${days} hari ${hours} jam lagi`;
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return `${hours} jam ${mins} mnt lagi`;
}

const IMAGE_SRC_CACHE = new Map<string, string>();
const IMAGE_SRC_CACHE_MAX = 150;

/**
 * Convert raw Base64 image strings stored in AKSARA RTDB (photoBase64, imageBase64, authorPhotoBase64)
 * into valid browser data URLs while leaving normal URLs untouched.
 * Memoized to avoid repeating Base64 regex work on every render.
 */
export function toImageSrc(raw?: string | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  if (!trimmed || trimmed === '-' || trimmed.toLowerCase() === 'null') return '';

  // Fast cache lookup using length + head + tail fingerprint (avoids storing huge duplicate keys)
  const key =
    trimmed.length > 96
      ? `${trimmed.length}:${trimmed.slice(0, 48)}:${trimmed.slice(-48)}`
      : trimmed;
  const cached = IMAGE_SRC_CACHE.get(key);
  if (cached !== undefined) return cached;

  let result = '';
  if (
    (trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('blob:') ||
      trimmed.startsWith('/')) &&
    !trimmed.startsWith('/9j/')
  ) {
    result = trimmed;
  } else if (trimmed.startsWith('data:image/')) {
    result = trimmed.replace(/\s+/g, '');
  } else {
    let clean = trimmed;
    if (clean.includes('base64,')) {
      clean = clean.split('base64,').pop() || clean;
    }
    // Normalize whitespace and URL-safe Base64 characters
    clean = clean.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (clean.length >= 32) {
      const pad = clean.length % 4;
      if (pad === 2) clean += '==';
      else if (pad === 3) clean += '=';

      let mime = 'image/jpeg';
      if (clean.startsWith('iVBOR')) mime = 'image/png';
      else if (clean.startsWith('UklGR')) mime = 'image/webp';
      else if (clean.startsWith('R0lGOD')) mime = 'image/gif';
      else if (clean.startsWith('Qk')) mime = 'image/bmp';
      else if (clean.startsWith('PHN2')) mime = 'image/svg+xml';
      else if (clean.startsWith('AAAA')) mime = 'image/avif';
      result = `data:${mime};base64,${clean}`;
    }
  }

  if (IMAGE_SRC_CACHE.size >= IMAGE_SRC_CACHE_MAX) {
    const firstKey = IMAGE_SRC_CACHE.keys().next().value;
    if (firstKey !== undefined) IMAGE_SRC_CACHE.delete(firstKey);
  }
  IMAGE_SRC_CACHE.set(key, result);
  return result;
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (cell: string | number) => {
    const str = String(cell ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function normalizeSafeUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[\w-]+(\.[\w-]+)+/.test(trimmed)
      ? `https://${trimmed}`
      : trimmed;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function calcProgramProgress(
  activities?: Array<{ done: boolean }>,
  fallback = 0
): number {
  if (!activities || activities.length === 0) {
    return Math.min(100, Math.max(0, Math.round(fallback)));
  }
  const doneCount = activities.filter((a) => a.done).length;
  return Math.round((doneCount / activities.length) * 100);
}

