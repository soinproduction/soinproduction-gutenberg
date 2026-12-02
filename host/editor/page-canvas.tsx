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
            const isPage = wp.data.useSelect(
                (select: any) => select('core/editor').getCurrentPostType() === 'page',
                []
            );
            const [targets, setTargets] = useState<{ header: HTMLElement; footer: HTMLElement } | null>(
                null
            );
            useEffect(() => {
                if (!isPage) return;
                const observers = new Map<Document, MutationObserver>();
                let mounts: { header: HTMLElement; footer: HTMLElement } | null = null;
                const sync = () => {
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
                        doc.body.classList.remove('site-page-canvas');
                    });
                    mounts?.header.remove();
                    mounts?.footer.remove();
                    setTargets(null);
                };
            }, [isPage]);
            if (!isPage || !site || !targets) return null;
            const resolved = mediaValues(site, window.SITE_EDITOR_CONFIG.media);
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
            return (
                <>
                    {createPortal(preview('header'), targets.header)}
                    {createPortal(preview('footer'), targets.footer)}
                </>
            );
        },
    });
}
