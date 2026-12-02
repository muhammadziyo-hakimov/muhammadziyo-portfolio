import { identity } from '../content';

/** My wordmark: the given name set plain, the family name in italic serif. */
export function Wordmark() {
  return (
    <span className="wordmark">
      <span className="wordmark-first">{identity.firstName.toLowerCase()}</span>
      <span className="wordmark-last">{identity.lastName.toLowerCase()}</span>
    </span>
  );
}

const M = 'M22 106V70a15 15 0 0 1 30 0v36M52 70a15 15 0 0 1 30 0v36';
const H = 'M106 106V28M106 74a18 18 0 0 1 36 0v32';

/**
 * Entrance symbol: "m" and "h" drawn as courtyard arches standing in water,
 * with one opal drop above them.
 */
export function Emblem() {
  return (
    <svg className="emblem" viewBox="0 0 164 164" width="164" height="164" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="opal" cx="35%" cy="30%" r="75%">
          <stop offset="0" stopColor="#fffdfb" />
          <stop offset=".4" stopColor="#cfe0f4" />
          <stop offset=".68" stopColor="#d9c4ee" />
          <stop offset="1" stopColor="#e9a9a6" />
        </radialGradient>
        <linearGradient id="sink" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".6" />
          <stop offset="1" stopColor="#fff" stopOpacity=".06" />
        </linearGradient>
        <mask id="reflection" maskUnits="userSpaceOnUse" x="0" y="110" width="164" height="52">
          <rect x="0" y="110" width="164" height="50" fill="url(#sink)" />
          <g className="emblem-wavelets" fill="#000">
            {[115, 123, 132, 142, 153].map((y, i) => (
              <rect key={y} x="-20" y={y} width="204" height={0.8 + i * 0.35} />
            ))}
          </g>
        </mask>
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth="9">
        <path className="emblem-stroke" d={M} pathLength="1" />
        <path className="emblem-stroke emblem-stroke-late" d={H} pathLength="1" />
      </g>
      <g mask="url(#reflection)">
        {/* Mirrored and foreshortened, so the arches show in the water. */}
        <g className="emblem-reflection" fill="none" stroke="currentColor" strokeWidth="9">
          <g transform="translate(0 168) scale(1 -.54)">
            <path d={M} />
            <path d={H} />
          </g>
        </g>
      </g>
      <path d="M8 108.5h148" stroke="currentColor" strokeWidth="1" opacity=".45" />
      <circle className="emblem-drop" cx="52" cy="34" r="11" fill="url(#opal)" />
    </svg>
  );
}
