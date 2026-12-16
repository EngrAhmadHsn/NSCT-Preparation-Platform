import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" tabIndex={-1} className="study-page study-page--narrow">
      <header className="study-intro">
        <h1>Page not found</h1>
        <p>This address doesn’t point to a page in the atlas. Find a course by name or code in the library.</p>
        <Link href="/#course-library" className="text-link">Back to the course library</Link>
      </header>
    </main>
  );
}
