import { Button } from '../../core/ui/button';
import { Link } from '../../adapters/next/router';

export function NotFoundView() {
  return (
    <section className="mx-auto flex min-h-[70dvh] max-w-7xl flex-col items-start justify-center gap-8 px-6 py-16">
      <h1 className="text-4xl">Page not found</h1>
      <p className="text-muted-foreground">The requested page is unavailable.</p>
      <Button asChild>
        <Link to="/">Back to home</Link>
      </Button>
    </section>
  );
}
