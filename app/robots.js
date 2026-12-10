import { SITE } from '../lib/seo';

export default function robots() {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/saqlangan', '/kabinet', '/kirish', '/markaz-kabineti'] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE
  };
}
