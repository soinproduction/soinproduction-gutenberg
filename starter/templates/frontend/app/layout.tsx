import type {ReactNode} from 'react';
import {SiteHead} from '@kit/host/next/head';
import {fontClassName} from '@kit/generated/fonts';
import theme from '@kit/generated/theme.json';
import './globals.css';
export default function RootLayout({children}:{children:ReactNode}){
  return <html lang={theme.language}><head><SiteHead/></head><body className={fontClassName}>{children}</body></html>;
}
