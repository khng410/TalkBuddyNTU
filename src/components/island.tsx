/** Gió's island. It starts as sand and gains a palm, an umbrella, a hut, a crab and a chest of pearls as `tier` goes from 0 to 5. */
export function Island({ className, tier = 5, children }: { className: string; tier?: number; children?: React.ReactNode }) {
  return (
    <svg viewBox="0 0 200 64" preserveAspectRatio="xMidYMax meet" className={`absolute right-0 bottom-0 ${className}`} aria-hidden="true">
      <path d="M4 64Q24 44 70 44t66-4q44-2 60 24z" fill="#f3d9a4" />
      <path d="M22 60q40-12 80-9t76 5" fill="none" stroke="#e6c27e" strokeWidth="2" strokeLinecap="round" />
      {tier >= 1 && (
        <>
      {/* palm */}
      <g className="is-palm">
      <path d="M150 46q8-18 0-32" fill="none" stroke="#a9744f" strokeWidth="6" strokeLinecap="round" />
      <path className="is-fronds" d="M150 14q-20-8-34 8q18-7 34-4zM150 14q-8-18-30-12q18 2 28 16zM150 14q10-18 32-10q-20 0-30 14zM150 14q22-6 32 12q-16-9-32-7z" fill="#3fae6a" stroke="#2e8b57" strokeWidth="1" strokeLinejoin="round" />
      <circle cx="147" cy="18" r="3.500" fill="#8a5a3b" />
      <circle className="is-coconut" cx="154" cy="19" r="3.500" fill="#8a5a3b" />
      </g>
        </>
      )}
      {tier >= 2 && (
        <>
      {/* umbrella */}
      <path d="M58 52l-6-28" stroke="#8a5a3b" strokeWidth="2.500" strokeLinecap="round" />
      <g className="is-canopy">
        <path d="M30 30q4-20 24-18t20 16q-22-4-44 2z" fill="#ff7a59" />
        <path d="M45 27q2-12 9-15q9 4 9 15q-9-1-18 0z" fill="#fff" />
      </g>
      {/* starfish */}
      <path className="is-star" d="M92 48l2.500 5l6 .500l-4.500 4l1.500 5.500l-5.500-3l-5.500 3l1.500-5.500l-4.500-4l6-.500z" fill="#ffb627" stroke="#e8930c" strokeWidth="1" strokeLinejoin="round" />
        </>
      )}
      {tier >= 3 && (
        <>
      {/* crab */}
      <g className="is-crab">
        {/* the hole it ducks into */}
        <ellipse className="is-hole" cx="118" cy="61" rx="8" ry="2.500" fill="#8a6a3a" opacity="0" />
        <g className="is-crab-body" fill="#ff5d5d" stroke="#c93c3c" strokeWidth="1">
          <ellipse cx="118" cy="55" rx="7" ry="4.500" />
          <circle cx="109" cy="51" r="2.500" />
          <circle cx="127" cy="51" r="2.500" />
          <path d="M112 58l-4 3M116 59l-2 4M120 59l2 4M124 58l4 3" fill="none" />
          <circle cx="116" cy="52" r="1" fill="#24455c" stroke="none" />
          <circle cx="120" cy="52" r="1" fill="#24455c" stroke="none" />
        </g>
      </g>
        </>
      )}
      {/* a hut with a lit window, and a chest of pearls */}
      {tier >= 4 && (
        <g stroke="#6b4a2f" strokeWidth="1.200" strokeLinejoin="round">
          <path d="M166 58V44h24v14z" fill="#d9a56a" />
          <path d="M163 45l15-14l15 14z" fill="#c0603f" />
          <rect x="173" y="49" width="6" height="9" fill="#6b4a2f" />
          <rect x="182" y="48" width="5" height="5" fill="#ffd166" />
        </g>
      )}
      {tier >= 5 && (
        <g className="is-chest" stroke="#6b4a2f" strokeWidth="1.200" strokeLinejoin="round">
          <path d="M131 58v-6q0-3.500 6-3.500t6 3.500v6z" fill="#a9744f" />
          <path d="M131 54h12" fill="none" />
          <circle className="is-pearl" cx="137" cy="47" r="2.800" fill="#fff" stroke="#9fbccb" strokeWidth="1" />
          <path d="M136 52h2v3h-2z" fill="#ffd166" stroke="none" />
        </g>
      )}
      {children}
    </svg>
  );
}
