import type { MetadataRoute } from 'next';
import { getSiteUrl } from '@/shared/seo/site-config';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/opengraph-image', '/twitter-image'],
        disallow: [
          '/dashboard',
          '/profile',
          '/api/',
          '/reset-password',
          '/forgot-password',
          '/auth/',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  };
}
