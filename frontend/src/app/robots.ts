import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/hotels', '/mess', '/explore', '/about', '/contact', '/partner-with-us', '/deliver-with-us'],
        disallow: ['/customer/', '/partner/', '/delivery/', '/admin/'],
      },
    ],
    sitemap: 'https://mahii.in/sitemap.xml',
  };
}
