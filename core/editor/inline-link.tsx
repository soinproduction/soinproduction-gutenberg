import { useState } from 'react';
import { ButtonLabel } from '../icons/button.js';
import { EditorAction } from '../ui/editor-action.js';
import { LinkModal } from './manual-record.js';
declare const wp:any;

/** Inline caption editing and a URL control share the same plain surface as the frontend. */
export function InlineLinkEditor({value={},setValue,className='',label='Link'}:any){
  const [open,setOpen]=useState(false);
  const setUrl=(url:string)=>setValue({...value,url,linkId:0,modalId:0});
  return <span className={['site-link','site-inline-link',className].filter(Boolean).join(' ')}
    onClick={event=>event.stopPropagation()}
    onKeyDownCapture={event=>{
      if(!(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=='k')return;
      event.preventDefault();event.stopPropagation();
      if(event.shiftKey)setUrl('');else setOpen(true);
    }}>
    <ButtonLabel attributes={{metadata:{siteButtonIcon:value.icon,siteButtonIconPosition:value.iconPosition}}}>
      <wp.blockEditor.RichText tagName="span" aria-label={label} value={value.text??''} placeholder={label+'…'}
        allowedFormats={['core/bold','core/italic','core/strikethrough','site/inline-icon','core/text-color']}
        onChange={(text:string)=>setValue({...value,text})} />
    </ButtonLabel>
    <span className="site-button-tools" contentEditable={false}>
      <EditorAction action="link" label="Edit link" onClick={()=>setOpen(true)} />
    </span>
    {open&&<LinkModal url={value.url??''} onChange={setUrl} onClose={()=>setOpen(false)} />}
  </span>;
}
