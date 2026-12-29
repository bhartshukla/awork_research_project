import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="container-page py-16 sm:py-24">
      <div className="panel mx-auto max-w-xl p-6 sm:p-8">
        <p className="eyebrow">Page not found</p>
        <h1 className="mt-2 text-2xl font-bold text-ink sm:text-3xl">
          This page does not exist
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          The address may be mistyped, or the page may not be part of this
          version. Your saved research sessions are unaffected.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link to="/" className="btn-primary">
            Return home
          </Link>
          <Link to="/discover" className="btn-secondary">
            Discover Research
          </Link>
        </div>
      </div>
    </div>
  );
}
