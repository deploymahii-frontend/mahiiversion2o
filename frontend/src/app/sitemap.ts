import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://mahii.in';
  const routes = ['', '/hotels', '/mess', '/explore', '/about', '/contact', '/partner-with-us', '/deliver-with-us', '/login', '/register'];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date('2026-12-11'),
    changeFrequency: route === '' || route === '/explore' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : 0.8,
  }));
}
