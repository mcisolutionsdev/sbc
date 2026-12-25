const PATHS = {
  people: "M2 21v-3q0-5 7-5t7 5v3 M9 3a4 4 0 1 0 .1 0 M16 4q6 3 0 7 M18 14q4 1 4 6",
  trade: "M3 7h18l-5-5 M21 17H3l5 5",
  calendar: "M3 5h18v16H3z M7 2v6 M17 2v6 M3 11h18",
  academy: "M2 9l10-6 10 6-10 6z M6 12v6q6 5 12 0v-6 M22 9v8",
  video: "M2 5h20v14H2z M10 9l5 3-5 3z",
  chart: "M3 3v18h19 M8 16v-5 M13 16V5 M18 16V8",
  arrow: "M5 12h14 M13 6l6 6-6 6",
  menu: "M3 5h18 M3 12h18 M3 19h18",
  close: "M5 5l14 14 M19 5L5 19",
  clock: "M12 3a9 9 0 1 0 .01 0 M12 7v5l3 2",
  place: "M12 21q-7-7-7-12a7 7 0 0 1 14 0q0 5-7 12z M12 7a2 2 0 1 0 .01 0",
  check: "M4 12l5 6L20 6",
  mail: "M3 5h18v14H3z M3 6l9 7 9-7",
  phone: "M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 2-2 2C10 21 3 14 3 5q0-2 2-2z",
  inbox: "M3 13l3-9h12l3 9v7H3z M3 13h5q1 3 4 3t4-3h5",
  home: "M3 11l9-8 9 8 M5 10v11h14V10",
  edit: "M4 20h4L19 9l-4-4L4 16z M13 7l4 4",
  plus: "M12 5v14 M5 12h14",
  logout: "M10 4H4v16h6 M15 8l4 4-4 4 M19 12H9",
  external: "M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 19 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
