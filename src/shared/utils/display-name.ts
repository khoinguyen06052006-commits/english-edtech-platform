const VIETNAMESE_SURNAMES = new Set([
  'nguyen',
  'tran',
  'le',
  'pham',
  'hoang',
  'huynh',
  'phan',
  'vu',
  'vo',
  'dang',
  'bui',
  'do',
  'ho',
  'ngo',
  'duong',
  'ly',
  'dinh',
  'trinh',
  'doan',
  'dao',
  'lam',
  'mai',
  'to',
  'ta',
  'truong',
  'vuong',
  'bach',
  'chau',
  'diep',
  'ha',
  'kieu',
  'luong',
  'nghiem',
  'quach',
  'tang',
  'thai',
  'tong',
  'van',
  'phung',
  'cao',
]);

function normalizeAsciiToken(word: string): string {
  return word
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

/**
 * Cleans extra spaces and shortens formal full names (including Western-flipped Google names
 * like "Khôi Nguyễn Ngọc Minh" or standard Vietnamese "Nguyễn Ngọc Minh Khôi") to a friendly name ("Khôi").
 */
export function formatFriendlyDisplayName(
  rawName: string | null | undefined
): string {
  if (!rawName) return '';

  // Trim and collapse internal spaces; strip email domain if an email leaked in
  let cleaned = rawName.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';

  if (cleaned.includes('@')) {
    cleaned = cleaned.split('@')[0]!.replace(/[._-]+/g, ' ').trim();
  }

  const parts = cleaned.split(' ').filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0]!;

  const firstAscii = normalizeAsciiToken(parts[0]!);
  const secondAscii = normalizeAsciiToken(parts[1]!);

  // Standard Vietnamese order: Surname first (e.g. "Nguyễn Ngọc Minh Khôi" -> "Khôi")
  if (VIETNAMESE_SURNAMES.has(firstAscii)) {
    return parts[parts.length - 1]!;
  }

  // Western/Google OAuth flipped order: Given Name first, Surname second (e.g. "Khôi Nguyễn Ngọc Minh" -> "Khôi")
  if (VIETNAMESE_SURNAMES.has(secondAscii)) {
    return parts[0]!;
  }

  // Default for other full names (e.g. "Alex Johnson" -> "Alex")
  return parts[0]!;
}
