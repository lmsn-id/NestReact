const star = (x: number, y: number, r: number, turn = 0) =>
  Array.from({ length: 10 }, (_, i) => {
    const angle = (i * Math.PI) / 5 - Math.PI / 2 + turn;
    const size = i % 2 ? r * 0.382 : r;
    return `${(x + size * Math.cos(angle)).toFixed(2)},${(y + size * Math.sin(angle)).toFixed(2)}`;
  }).join(' ');

/** Digambar sendiri karena Windows tidak menampilkan emoji bendera. */
const FLAGS = {
  id: (
    <>
      <path fill="#fff" d="M0 0h24v16H0z" />
      <path fill="#ce1126" d="M0 0h24v8H0z" />
    </>
  ),
  en: (
    <>
      <path fill="#012169" d="M0 0h24v16H0z" />
      <path stroke="#fff" strokeWidth="3.2" d="m0 0 24 16M24 0 0 16" />
      <path stroke="#c8102e" strokeWidth="1.2" d="m0 0 24 16M24 0 0 16" />
      <path stroke="#fff" strokeWidth="5.4" d="M12 0v16M0 8h24" />
      <path stroke="#c8102e" strokeWidth="3.2" d="M12 0v16M0 8h24" />
    </>
  ),
  zh: (
    <>
      <path fill="#ee1c25" d="M0 0h24v16H0z" />
      <g fill="#ff0">
        <polygon points={star(4, 4, 2.4)} />
        <polygon points={star(8, 1.6, 0.8, 0.4)} />
        <polygon points={star(9.6, 3.2, 0.8, 0.1)} />
        <polygon points={star(9.6, 5.6, 0.8)} />
        <polygon points={star(8, 7.2, 0.8, 0.4)} />
      </g>
    </>
  ),
};

/** Bahasa tanpa gambar di atas memakai ikon bola dunia. */
export default function Flag({ code }: { code: string }) {
  const flag = FLAGS[code as keyof typeof FLAGS];
  if (!flag) {
    return (
      <svg
        viewBox="0 0 24 24"
        className="size-4 shrink-0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 16"
      className="h-3.5 w-[1.3125rem] shrink-0 rounded-[2px] ring-1 ring-border"
      aria-hidden="true"
    >
      {flag}
    </svg>
  );
}
