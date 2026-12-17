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
        allow: ['/', '/api/og', '/opengraph-image', '/logo.png', '/figures/'],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: [
          '/api/notes/verify-otp',
          '/api/notes/send-otp',
          '/*?q=*',
          '/*?p=*',
          '/faculty/dashboard',
          '/admin',
          '/main',
          '/control-room',
          '/~offline',
        ],
      },
      {
        userAgent: '*',
        allow: [
          '/',
          '/routine/',
          '/my-routine',
          '/exams/',
          '/faculty',
          '/teacher/',
          '/handnotes/',
          '/questionbank/',
          '/transport',
          '/academic',
          '/empty-rooms',
          '/cgpa',
          '/attendance',
          '/blood-donors',
          '/batches',
          '/about',
          '/contact',
          '/privacy',
          '/terms',
        ],
        disallow: [
          '/api/notes/verify-otp',
          '/api/notes/send-otp',
          '/*?q=*',
          '/*?p=*',
          '/faculty/dashboard',
          '/admin',
          '/main',
          '/control-room',
          '/~offline',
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
    sitemap: 'https://www.diusync.com/sitemap.xml',
    host: 'https://www.diusync.com',
  };
}
