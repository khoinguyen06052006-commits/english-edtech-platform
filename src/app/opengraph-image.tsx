import { ImageResponse } from 'next/og';
import { renderLinguaCoreOgCard } from '@/shared/seo/og-card-template';

export const runtime = 'edge';
export const alt =
  'LinguaCore — Nền tảng tự học tiếng Anh toàn diện A1–C2';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(renderLinguaCoreOgCard(), {
    ...size,
  });
}
