import { Link } from 'react-router';
import { ArrowDiagonal } from '../components/Icons';
import { home, identity } from '../content';

export function Home() {
  return (
    <section className="page hero" aria-labelledby="hero-title">
      <div className="hero-group">
        <p className="hero-label">{identity.discipline}</p>
        <h1 id="hero-title" className="hero-title" data-page-heading tabIndex={-1}>
          <span className="hero-serif">{home.headlineSerif}</span> <span className="hero-sans">{home.headlineSans}</span>
        </h1>
        <Link to="/projects" className="pill pill-light">
          {home.cta} <ArrowDiagonal />
        </Link>
      </div>
    </section>
  );
}
