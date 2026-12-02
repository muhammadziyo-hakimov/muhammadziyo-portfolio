import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Sketch } from '../art/sketches';
import { ArrowDiagonal } from '../components/Icons';
import { projects, type DemoId, type Project } from '../content';
import { BookingDemo } from '../demos/BookingDemo';
import { LineBalanceDemo } from '../demos/LineBalanceDemo';
import { QueueDemo } from '../demos/QueueDemo';
import { drawSketch, useReveal } from '../lib/reveal';
import { consumeMorph, navigateWithCover } from '../lib/viewTransition';
import { useSite } from '../state';
import { NotFound } from './NotFound';

const demos: Record<DemoId, () => React.ReactNode> = {
  queue: () => <QueueDemo />,
  'line-balance': () => <LineBalanceDemo />,
  booking: () => <BookingDemo />,
};

/** A design decision beside the sketch that shows it; the sketch draws itself when reached. */
function Pair({ item, reverse }: { item: Project['decision']; reverse?: boolean }) {
  const figure = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = figure.current!;
    const draw = () => {
      const svg = node.querySelector('svg');
      if (svg) drawSketch(svg);
    };
    node.addEventListener('reveal', draw);
    return () => node.removeEventListener('reveal', draw);
  }, []);
  return (
    <section className="case-pair" data-reverse={reverse || undefined}>
      <div className="case-pair-text" data-reveal>
        <h2>{item.title}</h2>
        <p>{item.text}</p>
      </div>
      <figure ref={figure} data-reveal style={{ '--i': 1 } as React.CSSProperties}>
        <Sketch id={item.sketch} />
        <figcaption>{item.caption}</figcaption>
      </figure>
    </section>
  );
}

export function CaseStudy() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { reducedMotion } = useSite();
  const root = useRef<HTMLElement>(null);
  const hero = useRef<HTMLElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const nextImage = useRef<HTMLImageElement>(null);
  // Arriving by a cover morph, the hero is already in place.
  const [morphed] = useState(consumeMorph);
  const index = projects.findIndex((p) => p.slug === slug);
  const project = projects[index];
  useReveal(root, slug);

  // Parallax on the hero, the header backdrop and the reading progress line.
  useEffect(() => {
    if (!project) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = hero.current?.offsetHeight || 1;
      const progress = Math.min(1, Math.max(0, window.scrollY / height));
      if (!reducedMotion) hero.current?.style.setProperty('--p', progress.toFixed(4));
      root.current?.toggleAttribute('data-past', window.scrollY > height - 90);
      const room = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${room > 0 ? Math.min(1, window.scrollY / room).toFixed(4) : 0})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [project, reducedMotion]);

  if (!project) return <NotFound />;
  const next = projects[(index + 1) % projects.length]!;
  const nextPath = `/projects/${next.slug}`;
  const facts: [string, string | undefined][] = [
    ['Discipline', project.disciplines.join(', ')],
    ['Status', project.status],
    ['My role', project.role],
    ['Year', project.year],
  ];

  return (
    <article className="page case" ref={root} data-morphed={morphed || undefined}>
      <div className="case-progress" ref={bar} aria-hidden="true" />

      <header className="case-hero" ref={hero}>
        <figure className="case-cover">
          <img
            data-cover
            src={project.cover.src}
            width={project.cover.width}
            height={project.cover.height}
            alt={project.cover.alt}
            fetchPriority="high"
          />
        </figure>
        <nav className="crumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link to="/projects">Projects</Link>
            </li>
            <li aria-current="page">{project.name}</li>
          </ol>
        </nav>
        <div className="case-hero-inner">
          <h1 className="case-title" data-page-heading tabIndex={-1}>
            {project.name}
          </h1>
          <div className="case-hero-meta">
            <p className="case-discipline">{project.disciplines.join(' and ')}</p>
            <p>{project.descriptor}</p>
          </div>
        </div>
      </header>

      <div className="case-body">
        <section className="case-overview" aria-label="Overview">
          <div data-reveal>
            {project.overview.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {project.liveUrl && (
              <a className="pill pill-line" href={project.liveUrl} target="_blank" rel="noreferrer">
                Visit the live project <ArrowDiagonal />
              </a>
            )}
          </div>
          <dl data-reveal style={{ '--i': 1 } as React.CSSProperties}>
            {facts
              .filter(([, value]) => value)
              .map(([term, value]) => (
                <div key={term}>
                  <dt>{term}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        </section>

        <section className="case-process">
          <h2 data-reveal>How I would approach it</h2>
          <ol>
            {project.process.map((step, i) => (
              <li key={step.title} data-reveal style={{ '--i': i + 1 } as React.CSSProperties}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <Pair item={project.decision} />

        <section className="case-demo" data-reveal>
          <h2>{project.demo.title}</h2>
          <p>{project.demo.intro}</p>
          <div key={project.slug}>{demos[project.demo.id]()}</div>
        </section>

        <figure className="case-wide" data-reveal>
          <div className="case-media">
            <img
              src={project.detail.src}
              width={project.detail.width}
              height={project.detail.height}
              alt={project.detail.alt}
              loading="lazy"
            />
          </div>
          <figcaption>{project.detail.caption}</figcaption>
        </figure>

        <Pair item={project.pair} reverse />

        {project.outcome && (
          <section className="case-outcome" data-reveal>
            <h2>Outcome</h2>
            <p>{project.outcome}</p>
          </section>
        )}

        <nav className="case-next" aria-label="Next project">
          <Link
            to={nextPath}
            data-cursor="Next"
            onClick={(event) => navigateWithCover(event, navigate, nextPath, nextImage.current)}
          >
            <img ref={nextImage} src={next.cover.src} width={next.cover.width} height={next.cover.height} alt="" loading="lazy" />
            <span className="case-next-label">Next project</span>
            <strong>{next.name}</strong>
            <ArrowDiagonal />
          </Link>
        </nav>
      </div>
    </article>
  );
}
