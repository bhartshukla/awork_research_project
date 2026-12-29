import { Link } from 'react-router-dom';

export function Logo({ compact = false }: { compact?: boolean }) {
  return <Link to="/" className={`brand ${compact ? 'brand-compact' : ''}`} aria-label="AWORK.RE home">
    <span className="brand-image" aria-hidden="true"><img src="/logo.png" alt="" width="84" height="63" /></span>
    <span>Awork<span className="brand-accent">.Re</span></span>
  </Link>;
}
