import { NotFoundView } from '../system/not-found.js';
export const metadata = { title: 'Page not found', robots: { index: false, follow: false } };
export default function NotFound() {
  return <NotFoundView />;
}
