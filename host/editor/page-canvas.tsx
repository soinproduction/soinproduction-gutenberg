import {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import {BlockList} from '../rendering/block-list.js';
import {mediaValues} from '../media/resolve.js';

declare const wp: any;

/** Preview shared site parts without storing them in the page's block content. */
export function registerPageCanvas(useSiteData: () => any) {
    wp.plugins.registerPlugin('site-page-canvas', {
        render: () => {
            const site = useSiteData();
            const {isPage, title} = wp.data.useSelect(
                (select: any) => ({
                    isPage: select('core/editor').getCurrentPostType() === 'page',
                    title: select('core/editor').getEditedPostAttribute('title') ?? '',
                }),
                []
            );
            const TitleSlot = wp.editor?.PluginPostStatusInfo;
            const titleInAside = isPage && Boolean(TitleSlot);
            const [titleTarget, setTitleTarget] = useState<HTMLElement | null>(null);
            const [targets, setTargets] = useState<{ header: HTMLElement; footer: HTMLElement } | null>(
                null
            );
            useEffect(() => {
                if (!isPage) return;
                const observers = new Map<Document, MutationObserver>();
                let mounts: { header: HTMLElement; footer: HTMLElement } | null = null;
                let titleMount: HTMLElement | null = null;
                const syncTitle = () => {
                    const summary = document.querySelector('.editor-post-summary');
                    const anchor = summary?.querySelector('.editor-post-featured-image') ??
                        summary?.querySelector('.editor-post-card-panel');
                    if (!titleInAside || !anchor) {
                        if (titleMount) {
                            titleMount.remove();
                            titleMount = null;
                            setTitleTarget(null);
                        }
                        return;
                    }
                    if (!titleMount) {
                        titleMount = document.createElement('div');
                        titleMount.className = 'site-page-title site-control-scope';
                        setTitleTarget(titleMount);
                    }
                    if (anchor.nextElementSibling !== titleMount) anchor.after(titleMount);
                };
                const sync = () => {
                    syncTitle();
                    const docs = [document];
                    for (const iframe of document.querySelectorAll('iframe')) {
                        try {
                            if (iframe.contentDocument) docs.push(iframe.contentDocument);
                        } catch {
                            /* Cross-origin frames are unrelated. */
                        }
                    }
                    for (const doc of docs) {
                        if (!observers.has(doc)) {
                            const observer = new MutationObserver(sync);
                            observer.observe(doc, {childList: true, subtree: true});
                            observers.set(doc, observer);
                        }
                        const root = doc.querySelector('.block-editor-block-list__layout.is-root-container');
                        if (!root || !root.parentElement) continue;
                        doc.body.classList.add('site-page-canvas');
                        doc.body.classList.toggle('site-page-title-in-aside', titleInAside);
                        if (mounts?.header.isConnected && mounts.header.nextElementSibling === root) return;
                        mounts?.header.remove();
                        mounts?.footer.remove();
                        const header = doc.createElement('div'),
                            footer = doc.createElement('div');
                        header.className = 'site-preview site-canvas-part site-canvas-header';
                        footer.className = 'site-preview site-canvas-part site-canvas-footer';
                        header.contentEditable = footer.contentEditable = 'false';
                        header.setAttribute('aria-label', 'Site header preview');
                        footer.setAttribute('aria-label', 'Site footer preview');
                        root.before(header);
                        root.after(footer);
                        mounts = {header, footer};
                        setTargets(mounts);
                        return;
                    }
                };
                sync();
                document.addEventListener('load', sync, true);
                return () => {
                    document.removeEventListener('load', sync, true);
                    observers.forEach((observer, doc) => {
                        observer.disconnect();
                        doc.body.classList.remove('site-page-canvas', 'site-page-title-in-aside');
                    });
                    mounts?.header.remove();
                    mounts?.footer.remove();
                    titleMount?.remove();
                    setTitleTarget(null);
                    setTargets(null);
                };
            }, [isPage, titleInAside]);
            if (!isPage) return null;
            const resolved = site && mediaValues(site, window.SITE_EDITOR_CONFIG.media);
            const preview = (part: 'header' | 'footer') => (
                <div
                    onClickCapture={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                    }}
                    onAuxClickCapture={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                    }}
                >
                    <BlockList blocks={resolved[part] ?? []} site={resolved}/>
                </div>
            );
            const titleControl = (
                <wp.components.TextControl
                    label="Page title"
                    value={title}
                    onChange={(value: string) => wp.data.dispatch('core/editor').editPost({title: value})}
                />
            );
            return (
                <>
                    {titleInAside && (titleTarget
                        ? createPortal(titleControl, titleTarget)
                        : <TitleSlot className="site-page-title site-control-scope">{titleControl}</TitleSlot>
                    )}
                    {site && targets && createPortal(preview('header'), targets.header)}
                    {site && targets && createPortal(preview('footer'), targets.footer)}
                </>
            );
        },
    });
}
