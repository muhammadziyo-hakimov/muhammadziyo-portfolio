import { Link } from 'react-router';
import { ArrowDiagonal } from '../components/Icons';

export function NotFound() {
  return (
    <section className="page hero" aria-labelledby="lost-title">
      <div className="hero-group">
        <h1 id="lost-title" className="hero-title" data-page-heading tabIndex={-1}>
          <span className="hero-serif">Nothing here,</span> <span className="hero-sans">only water</span>
        </h1>
        <p className="hero-label">That address does not match a page on this site.</p>
        <div className="lost-actions">
          <Link to="/" className="pill pill-light">
            Back to the courtyard <ArrowDiagonal />
          </Link>
          <Link to="/projects" className="pill pill-line">
            See projects <ArrowDiagonal />
          </Link>
        </div>
      </div>
    </section>
  );
}
