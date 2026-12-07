'use client';
import { Paintbrush } from 'lucide-react';
import { ContentButton } from '../implementation/content.js';
import { buttonStyleOptions } from '../implementation/data.js';
declare const wp: any;

export const buttonStyle = (button: any, fallback?: string) => {
  const style = button.style || fallback;
  return style ? `is-style-studio-${style}` : undefined;
};

export function SiteButton({ button, fallback, className }: { button: any; fallback?: string; className?: string }) {
  return (
    <ContentButton
      className={className}
      attributes={{
        text: button.text,
        width: button.width,
        url: button.url,
        className: buttonStyle(button, fallback),
        metadata: {
          siteLinkId: button.linkId,
          siteModalId: button.modalId,
          siteModalPlan: button.plan,
          siteButtonIcon: button.icon,
          siteButtonIconPosition: button.iconPosition,
        },
      }}
    />
  );
}

/** One native menu shared by authored buttons and collection controls. */
export function ButtonStylePicker({ button, onChange }: { button: any; onChange: (next: any) => void }) {
  return <wp.components.DropdownMenu className="site-button-style" label="Button style" icon={<Paintbrush size={20} aria-hidden="true" />}>
    {({onClose}:any)=><wp.components.MenuItemsChoice choices={buttonStyleOptions} value={button.style??''}
      onSelect={(style:string)=>{onChange({...button,style});onClose();}} />}
  </wp.components.DropdownMenu>;
}
