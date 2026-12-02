const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'square' as const,
  'aria-hidden': true,
  focusable: false,
};

/** Diagonal arrow pointing down and to the right. */
export const ArrowDiagonal = () => (
  <svg {...base} className="icon icon-arrow" viewBox="0 0 12 12" width="11" height="11">
    <path d="M2 2l8 8M10 3.5V10H3.5" />
  </svg>
);

export const ChevronDown = () => (
  <svg {...base} className="icon" viewBox="0 0 12 12" width="12" height="12">
    <path d="M2.5 4.5L6 8l3.5-3.5" />
  </svg>
);

export const Globe = () => (
  <svg {...base} strokeWidth={1.2} className="icon" viewBox="0 0 24 24" width="22" height="22">
    <circle cx="12" cy="12" r="9" />
    <ellipse cx="12" cy="12" rx="4.2" ry="9" />
    <path d="M3.4 9h17.2M3.4 15h17.2" />
  </svg>
);

export const Close = () => (
  <svg {...base} className="icon" viewBox="0 0 16 16" width="16" height="16">
    <path d="M3 3l10 10M13 3L3 13" />
  </svg>
);
