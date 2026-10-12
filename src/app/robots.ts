import { MetadataRoute } from 'next'
 
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/main/', '/control-room/'],
      },
      {
        // Block AI crawlers and scrapers (Google Extended, OpenAI, Anthropic, etc.)
        userAgent: [
          'Google-Extended', 
          'GPTBot', 
          'ChatGPT-User', 
          'CCBot', 
          'Anthropic-ai', 
          'Claude-Web', 
          'Cohere-ai', 
          'Omgilibot', 
          'Omgili', 
          'FacebookBot', 
          'Bytespider',
          'PerplexityBot',
          'Diffbot'
        ],
        disallow: '/',
      }
    ],
    sitemap: 'https://diusync.com/sitemap.xml',
  }
}
