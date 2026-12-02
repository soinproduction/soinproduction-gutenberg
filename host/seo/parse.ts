import { parseDocument } from 'htmlparser2';
import type { Metadata } from 'next';
/** Rewrite document URLs only; media and external canonical URLs retain their hosts. */
export function publicSeoUrl(value: string, cmsOrigin: string, siteOrigin: string) {
  if (!/^(?:https?:)?\/\//.test(value)) return value;
  try {
    const url = new URL(value, cmsOrigin);
    if (
      url.origin !== new URL(cmsOrigin).origin ||
      /^\/wp-(content|includes|json)(\/|$)/.test(url.pathname)
    )
      return value;
    const base = new URL(siteOrigin);
    url.protocol = base.protocol;
    url.host = base.host;
    return url.toString();
  } catch {
    return value;
  }
}
export function parseRankMathHead(html: string, cmsOrigin: string, siteOrigin: string) {
  const metas = new Map<string, string[]>(),
    links: any[] = [],
    schemas: any[] = [];
  let title = '';
  const url = (v: string) => publicSeoUrl(v, cmsOrigin, siteOrigin);
  const schemaUrls = (v: any): any =>
    Array.isArray(v)
      ? v.map(schemaUrls)
      : v && typeof v === 'object'
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, schemaUrls(x)]))
        : typeof v === 'string'
          ? url(v)
          : v;
  const text = (n: any): string =>
    n.type === 'text' ? n.data : (n.children ?? []).map(text).join('');
  const visit = (n: any) => {
    const a = n.attribs ?? {};
    if (n.name === 'title') title = text(n);
    if (n.name === 'meta' && (a.name || a.property)) {
      const key = a.name || a.property;
      metas.set(key, [...(metas.get(key) ?? []), a.content ?? '']);
    }
    if (n.name === 'link') links.push(a);
    if (n.name === 'script' && a.type === 'application/ld+json') {
      try {
        schemas.push(schemaUrls(JSON.parse(text(n))));
      } catch {}
    }
    for (const child of n.children ?? []) visit(child);
  };
  for (const node of parseDocument(html).children) visit(node);
  const one = (k: string) => metas.get(k)?.[0];
  const robots: any = {};
  for (const token of (one('robots') ?? '').split(/,\s*/)) {
    const [key, ...parts] = token.trim().split(':');
    if (!key) continue;
    if (key === 'noindex') robots.index = false;
    else if (key === 'index') robots.index = true;
    else if (key === 'nofollow') robots.follow = false;
    else if (key === 'follow') robots.follow = true;
    else if (key === 'none') {
      robots.index = false;
      robots.follow = false;
    } else robots[key] = parts.length ? parts.join(':') : true;
  }
  const images = (metas.get('og:image') ?? []).map((image, i) => ({
    url: image,
    alt: metas.get('og:image:alt')?.[i],
    width: Number(metas.get('og:image:width')?.[i]) || undefined,
    height: Number(metas.get('og:image:height')?.[i]) || undefined,
  }));
  const languages = Object.fromEntries(
    links.filter((a) => a.rel === 'alternate' && a.hreflang).map((a) => [a.hreflang, url(a.href)])
  );
  const metadata: Metadata = {
    ...(title ? { title: { absolute: title } } : {}),
    description: one('description') ?? null,
    alternates: {
      canonical: links.find((a) => a.rel === 'canonical')?.href
        ? url(links.find((a) => a.rel === 'canonical').href)
        : undefined,
      ...(Object.keys(languages).length ? { languages } : {}),
    },
    ...(Object.keys(robots).length ? { robots } : {}),
    openGraph: {
      title: one('og:title'),
      description: one('og:description'),
      url: one('og:url') ? url(one('og:url')!) : undefined,
      siteName: one('og:site_name'),
      locale: one('og:locale'),
      type: (one('og:type') ?? 'website') as any,
      images,
      ...(one('article:published_time')
        ? {
            publishedTime: one('article:published_time'),
            modifiedTime: one('article:modified_time'),
            authors: metas.get('article:author'),
          }
        : {}),
    },
    twitter: {
      card: one('twitter:card') as any,
      title: one('twitter:title'),
      description: one('twitter:description'),
      images: metas.get('twitter:image'),
      site: one('twitter:site'),
      creator: one('twitter:creator'),
    },
    other: Object.fromEntries(
      [...metas].filter(
        ([k]) =>
          ![
            'description',
            'robots',
            'viewport',
            'charset',
            'twitter:card',
            'twitter:title',
            'twitter:description',
            'twitter:image',
            'twitter:site',
            'twitter:creator',
          ].includes(k) &&
          !k.startsWith('og:') &&
          !k.startsWith('article:')
      )
    ),
  };
  const handled = [
    'og:title',
    'og:description',
    'og:url',
    'og:site_name',
    'og:locale',
    'og:type',
    'og:image',
    'og:image:width',
    'og:image:height',
    'og:image:alt',
  ];
  const extras = [...metas]
    .filter(([key]) => key.startsWith('og:') && !handled.includes(key))
    .flatMap(([property, values]) => values.map((content) => ({ property, content })));
  return { metadata, schemas, extras };
}

/** Stable query transport to the SEO owner; repeated filter values remain separate. */
export function seoQueryString(query: Record<string, string | string[] | undefined> = {}) {
  return new URLSearchParams(Object.keys(query).sort().flatMap(key => {
    const value = query[key];
    return (Array.isArray(value) ? value : value === undefined ? [] : [value]).map(item => [key, item]);
  })).toString();
}
