import type { MetadataRoute } from 'next'

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: 'https://siddu-portfolio-sable.vercel.app', lastModified: new Date(), priority: 1 }]
}
