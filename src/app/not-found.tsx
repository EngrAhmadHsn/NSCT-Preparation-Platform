import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="mx-auto grid w-full max-w-2xl gap-4 px-4 py-16 text-center outline-none">
      <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground">
        That page does not exist in the NSCT 2027 Prep app. Course pages live under the course list on the home page.
      </p>
      <p>
        <Link href="/" className="text-primary underline-offset-4 hover:underline">
          ← Back to all courses
        </Link>
      </p>
    </main>
  );
}
