export const DEFAULT_SITE_URL = 'https://english-edtech-platform.vercel.app';

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) return DEFAULT_SITE_URL;
  try {
    const normalized = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    const parsed = new URL(normalized);
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

export const SITE_NAME = 'LinguaCore';
export const SITE_DEFAULT_TITLE =
  'LinguaCore — Nền Tảng Tự Học Tiếng Anh Toàn Diện A1–C2';
export const SITE_DESCRIPTION =
  'Học từ vựng theo Cây Mindmap 114+ chủ đề, đọc hiểu phân cấp A1–C2, làm chủ 116+ chủ điểm ngữ pháp và luyện phản xạ 4 kỹ năng tiếng Anh mỗi ngày cùng LinguaCore.';
