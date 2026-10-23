import { MetadataRoute } from 'next'
 
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: 'Mediapartners-Google',
        allow: '/',
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/admin/', '/main/', '/control-room/'],
      },
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/main/', '/control-room/'],
      },
      {
        // Restrict aggressive AI scrapers from crawling non-public data
        userAgent: [
          'CCBot', 
          'Anthropic-ai', 
          'Claude-Web', 
          'Cohere-ai', 
          'Omgilibot', 
          'Omgili', 
          'FacebookBot', 
          'Bytespider',
          'Diffbot'
        ],
        disallow: ['/admin/', '/main/', '/control-room/'],
      }
    ],
    sitemap: 'https://diusync.com/sitemap.xml',
  }
}
