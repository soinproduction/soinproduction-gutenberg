'use client';
export default function ErrorPage({reset}:{reset:()=>void}){return <main className="mx-auto max-w-7xl px-gutter py-section-standard"><h1 className="text-3xl">Unable to load this page</h1><p className="mt-preset-40">Please try loading the page again.</p><button className="btn-primary mt-preset-50" onClick={reset}>Try again</button></main>;}
