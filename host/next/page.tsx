import {seoQueryString} from '../seo/parse.js';
import {getSeo} from '../seo/server.js';
import {SeoSchema} from '../seo/schema.js';
import {notFound} from 'next/navigation';
import type {Metadata} from 'next';
import {getSite, getPage} from '../cms/server.js';
import {SiteShell} from '../../generated/adapters.js';
import {BlockList} from '../rendering/block-list.js';

type Props = {
    params: Promise<{ path?: string[] }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({params, searchParams}: Props): Promise<Metadata> {
    const path = (await params).path?.join('/') ?? '';
    const page = await getPage(path);
    if (!page) notFound();
    const search = seoQueryString(await searchParams);
    const [seo, site] = await Promise.all([getSeo(path, search), getSite()]);
    if (seo) return {...seo.metadata, icons: site?.meta?.icons ?? undefined};
    const url =
        page.url ??
        new URL('/' + path, process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').toString();
    return {
        title: [page.title, site?.meta?.title]
            .filter(Boolean)
            .join(' — '),
        icons: site?.meta?.icons ?? undefined,
        description: page.description || undefined,
        alternates: {canonical: url},
        openGraph: {
            title: page.title,
            description: page.description,
            url,
            type: page.type === 'post' ? 'article' : 'website',
        },
    };
}

export default async function Page({params, searchParams}: Props) {
    const path = (await params).path?.join('/') ?? '';
    const page = await getPage(path);
    if (!page) notFound();
    const query = await searchParams;
    const [site, seo] = await Promise.all([getSite(), getSeo(path, seoQueryString(query))]);
    return (
        <>
            <SeoSchema schemas={seo?.schemas ?? []} extras={seo?.extras ?? []}/>
            <SiteShell site={{...site, query}} record={page.record}>
                <BlockList blocks={page.blocks} record={page.record} site={{...site, query}}/>
            </SiteShell>
        </>
    );
}
