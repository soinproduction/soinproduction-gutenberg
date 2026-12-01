'use client';
import { Field, useField } from '../../core/fields/render.js';
import { ContentButton } from '../buttons/implementation/content.js';
import { kit, type Props } from '../../shared/index.js';

/** An editable text link: it keeps the existing link value, without button presentation. */
export const Link = kit<Props & { icon?: string }>(
  'link',
  ({label, icon}) => ({type:'link', label:label ?? 'Link', controlOptions:{appearance:'link', icon}}),
  ({name, className, icon}) => {
    const scope=useField(name);
    if(scope.edit) return <Field name={name} className={className} />;
    const value=scope.value ?? {};
    if(!value.text) return null;
    return <ContentButton unstyled fixedLayout className={className} attributes={{
      text:value.text, url:value.url, linkTarget:value.linkTarget, rel:value.rel,
      metadata:{siteLinkId:value.linkId,siteModalId:value.modalId,siteModalPlan:value.plan,
        siteButtonIcon:value.icon ?? icon,siteButtonIconPosition:value.iconPosition},
    }} />;
  }
);
