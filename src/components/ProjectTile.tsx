import { useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Project } from '../content';
import { navigateWithCover } from '../lib/viewTransition';
import { ArrowDiagonal } from './Icons';

type Props = Omit<React.ComponentProps<typeof Link>, 'to'> & { project: Project };

/** A project cover that leans toward the pointer and grows into its case study when opened. */
export function ProjectTile({ project, onClick, ...link }: Props) {
  const navigate = useNavigate();
  const image = useRef<HTMLImageElement>(null);
  const { cover } = project;
  const to = `/projects/${project.slug}`;

  const lean = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--tx', ((event.clientX - box.left) / box.width - 0.5).toFixed(3));
    event.currentTarget.style.setProperty('--ty', ((event.clientY - box.top) / box.height - 0.5).toFixed(3));
  };
  const settle = (event: React.PointerEvent<HTMLAnchorElement>) => {
    event.currentTarget.style.setProperty('--tx', '0');
    event.currentTarget.style.setProperty('--ty', '0');
  };

  return (
    <Link
      className="tile"
      to={to}
      data-slug={project.slug}
      data-cursor="View"
      draggable={false}
      onPointerMove={lean}
      onPointerLeave={settle}
      onClick={(event) => {
        onClick?.(event);
        navigateWithCover(event, navigate, to, image.current);
      }}
      {...link}
    >
      <span className="tile-image">
        <img ref={image} src={cover.src} width={cover.width} height={cover.height} alt="" draggable={false} />
      </span>
      <span className="tile-caption">
        <span className="tile-name">{project.name}</span>
        <span className="tile-descriptor">{project.descriptor}</span>
        <ArrowDiagonal />
      </span>
    </Link>
  );
}
