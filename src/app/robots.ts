import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: 'Mediapartners-Google',
        allow: '/',
      },
      {
        userAgent: 'Googlebot-Image',
        allow: ['/', '/opengraph-image', '/logo.png', '/figures/'],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
      },
      {
        userAgent: '*',
        allow: [
          '/',
          '/routine/',
          '/my-routine',
          '/exams/',
          '/faculty',
          '/handnotes/',
          '/questionbank/',
          '/transport',
          '/academic',
          '/empty-rooms',
          '/cgpa',
          '/attendance',
          '/blood-donors',
          '/batches',
        ],
        disallow: [
          '/api/notes/verify-otp',
          '/api/notes/send-otp',
        ],
      },
      {
        userAgent: [
          'CCBot',
          'Anthropic-ai',
          'Claude-Web',
          'Cohere-ai',
          'Omgilibot',
          'Omgili',
          'FacebookBot',
          'Bytespider',
          'Diffbot',
        ],
        disallow: ['/api/'],
      },
    ],
    sitemap: 'https://diusync.com/sitemap.xml',
    host: 'https://diusync.com',
  };
}
