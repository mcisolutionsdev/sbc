/** Tranh nền của bản demo: chùa bên hồ, vòng quay và dãy núi. Chỉ để trang trí. */
export function Skyline({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 540 218" fill="none" aria-hidden="true">
      <circle cx="358" cy="102" r="74" fill="#f1d786" />
      <path fill="#54a987" d="M0 182L65 138 97 142 168 115 201 129 257 103 328 147 405 91 464 129 540 77V188H0Z" />
      <path fill="#267f67" d="M0 183L93 154 125 165 169 143 225 162 289 126 362 161 412 149 478 103 540 138V195H0Z" />
      <g fill="#083e36">
        <path d="M145 182h280l-30-10-87-3-107 4zM241 169v-43h92v43zM251 121V88h72v33zM265 85V58h44v27z" />
        <path d="M226 112q61 23 122 0l-15 16h-92z M238 78q49 20 98 0l-13 13h-72z M251 48q33 16 36-17 4 33 36 17l-14 14h-44z" />
        {[0, 1, 2].flatMap((floor) =>
          [0, 1, 2].map((door) => (
            <path
              key={`${floor}${door}`}
              transform={`translate(${250 + floor * 10 + door * (30 - floor * 7)} ${168 - floor * 32}) scale(${1 - floor * 0.21})`}
              fill="#94c4a5"
              d="M0 0v-22a7 7 0 0 1 14 0V0z"
            />
          )),
        )}
        <path d="M370 170q38-72 99-35 45-55 83-26v76H357z" />
      </g>
      <g stroke="#ccedd0" strokeLinecap="round">
        <path d="M56 183h463M148 189h212m20 0h40m-208 6h108m-90 7h54m-9 6h33m26-10h45m-264-4h59M115 71q10-4 17 6 4-13 16-12m25-19q8-3 13 4 6-10 12-7" />
      </g>
    </svg>
  );
}

function Orbit() {
  return (
    <svg viewBox="0 0 500 220" aria-hidden="true">
      <g fill="none" stroke="#8ebcee" strokeWidth="2">
        {Array.from({ length: 17 }, (_, i) => (
          <ellipse key={i} cx="315" cy="118" rx="148" ry="64" transform={`rotate(${i * 10} 315 118)`} />
        ))}
      </g>
      <circle cx="315" cy="118" r="38" fill="#ffe1a3" />
    </svg>
  );
}

function Peaks() {
  return (
    <svg viewBox="0 0 500 220" aria-hidden="true">
      <circle cx="310" cy="56" r="46" fill="#ffd985" />
      <path fill="#db8a71" d="M0 209L213 70 359 159 500 22V220H0Z" />
      <path fill="#c76658" d="M0 220L125 125 209 182 371 69 500 168V220Z" />
      <path fill="#743335" d="M0 220L189 146 253 182 500 98V220Z" />
    </svg>
  );
}

const COVERS = [
  { tone: "cover-green", art: <Skyline /> },
  { tone: "cover-blue", art: <Orbit /> },
  { tone: "cover-red", art: <Peaks /> },
];

export function Cover({ index, label }: { index: number; label: string }) {
  const { tone, art } = COVERS[index % COVERS.length]!;
  return (
    <div className={`cover ${tone}`}>
      {art}
      <span className="cover-label">{label}</span>
    </div>
  );
}
