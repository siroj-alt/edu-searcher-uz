import { SITE } from '../lib/seo';

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/saqlangan'] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE
  };
}
