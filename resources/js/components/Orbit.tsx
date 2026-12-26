const RINGS = [0, 60, 120];
const PATH = 'M 12 200 a 188 70 0 1 0 376 0 a 188 70 0 1 0 -376 0';

/** Logo di tengah lintasan elektron. Hiasan, jadi disembunyikan dari pembaca layar. */
export default function Orbit({ className = '' }: { className?: string }) {
  return (
    <div className={`relative aspect-square ${className}`} aria-hidden="true">
      <svg viewBox="0 0 400 400" className="absolute inset-0 size-full">
        {RINGS.map((angle, index) => (
          <g key={angle} transform={`rotate(${angle + 15} 200 200)`}>
            <path
              d={PATH}
              fill="none"
              className="stroke-accent"
              strokeOpacity={0.35}
              strokeWidth={1.5}
            />
            <circle
              r={index === 1 ? 7 : 5}
              className={`electron ${index === 1 ? 'fill-primary' : 'fill-accent'}`}
              style={{
                offsetPath: `path('${PATH}')`,
                animationDelay: `${index * -3}s`,
              }}
            />
          </g>
        ))}
      </svg>
      <img
        src="/logo.webp"
        alt=""
        width={640}
        height={603}
        className="absolute inset-[27%] size-[46%] object-contain"
      />
    </div>
  );
}
