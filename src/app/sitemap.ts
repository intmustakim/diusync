import { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://diusync.com'
  const currentDate = new Date()

  const staticRoutes = [
    '',
    '/about',
    '/academic',
    '/attendance',
    '/batches',
    '/blood-donors',
    '/cgpa',
    '/cr-info',
    '/custom-routine',
    '/empty-rooms',
    '/faculty',
    '/faculty/login',
    '/menu',
    '/notes',
    '/profile',
    '/registered-courses',
    '/routine/my-routine',
    '/routine-matcher'
  ];

  return staticRoutes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: currentDate,
    changeFrequency: 'daily',
    priority: route === '' ? 1.0 : 0.8,
  }))
}
