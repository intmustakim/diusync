import { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://diusync.com';
  const currentDate = new Date();

  // Core public static hubs
  const routes: {
    path: string;
    priority: number;
    changeFrequency: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  }[] = [
    // Top-tier Landing & Hubs
    { path: '', priority: 1.0, changeFrequency: 'daily' },
    { path: '/routine', priority: 0.95, changeFrequency: 'daily' },
    { path: '/coverpage', priority: 0.95, changeFrequency: 'daily' },
    { path: '/questionbank', priority: 0.95, changeFrequency: 'daily' },
    { path: '/exams', priority: 0.95, changeFrequency: 'daily' },
    { path: '/my-routine', priority: 0.95, changeFrequency: 'daily' },
    { path: '/routine/my-routine', priority: 0.95, changeFrequency: 'daily' },
    { path: '/handnotes', priority: 0.95, changeFrequency: 'daily' },
    { path: '/transport', priority: 0.9, changeFrequency: 'daily' },
    { path: '/academic', priority: 0.9, changeFrequency: 'daily' },
    { path: '/empty-rooms', priority: 0.9, changeFrequency: 'daily' },
    { path: '/faculty', priority: 0.9, changeFrequency: 'daily' },
    { path: '/cgpa', priority: 0.85, changeFrequency: 'weekly' },
    { path: '/blood-donors', priority: 0.85, changeFrequency: 'daily' },
    { path: '/batches', priority: 0.85, changeFrequency: 'daily' },
    { path: '/routine-matcher', priority: 0.85, changeFrequency: 'daily' },
    { path: '/attendance', priority: 0.85, changeFrequency: 'weekly' },
    { path: '/notes', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/cr-info', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/registered-courses', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/custom-routine', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/promotion', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/menu', priority: 0.8, changeFrequency: 'weekly' },
    { path: '/profile', priority: 0.75, changeFrequency: 'weekly' },

      // Information & Legal
      { path: '/about', priority: 0.8, changeFrequency: 'monthly' },
      { path: '/contributors', priority: 0.75, changeFrequency: 'monthly' },
      { path: '/contributor', priority: 0.75, changeFrequency: 'monthly' },
      { path: '/contact', priority: 0.75, changeFrequency: 'monthly' },
      { path: '/feedback', priority: 0.7, changeFrequency: 'monthly' },
      { path: '/bug', priority: 0.7, changeFrequency: 'monthly' },
      { path: '/faculty/login', priority: 0.6, changeFrequency: 'monthly' },
      { path: '/crs', priority: 0.7, changeFrequency: 'monthly' },
      { path: '/terms', priority: 0.5, changeFrequency: 'monthly' },
      { path: '/privacy', priority: 0.5, changeFrequency: 'monthly' },
      { path: '/cookies', priority: 0.5, changeFrequency: 'monthly' },
      { path: '/dmca', priority: 0.5, changeFrequency: 'monthly' },
      { path: '/privacy-policy', priority: 0.5, changeFrequency: 'monthly' },
    ];

  // DIU Department Hubs
  const departments = [
    'cse',
    'swe',
    'eee',
    'civil',
    'bba',
    'english',
    'law',
    'pharmacy',
    'textile',
    'mct',
    'ged',
    'ds',
    'swe-evening',
  ];

  departments.forEach((dept) => {
    routes.push({
      path: `/routine/${dept}`,
      priority: 0.85,
      changeFrequency: 'daily',
    });
    routes.push({
      path: `/exams/${dept}`,
      priority: 0.85,
      changeFrequency: 'daily',
    });
  });

  return routes.map((item) => ({
    url: `${baseUrl}${item.path}`,
    lastModified: currentDate,
    changeFrequency: item.changeFrequency,
    priority: item.priority,
  }));
}
