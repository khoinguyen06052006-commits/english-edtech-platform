import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'LinguaCore — Nền Tảng Học Tiếng Anh Thông Minh',
    short_name: 'LinguaCore',
    description:
      'Học tiếng Anh 4 kỹ năng với Flashcard SM-2, Cây Từ Vựng, Bài Đọc, Ngữ Pháp, Mini-Game, Phòng Phát Âm và Nhật Ký Viết.',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    theme_color: '#0B1120',
    background_color: '#0B1120',
    lang: 'vi',
    icons: [
      {
        src: '/icons/icon-192.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
    ],
  };
}
