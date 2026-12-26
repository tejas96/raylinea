/** Small line icons, drawn on 24 by 24. */
export const icons = {
  boxes: 'M4 13h7v7H4zM13 13h7v7h-7zM8.5 4h7v7h-7z',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4z',
  chart: 'M5 20V11M11 20V4M17 20v-6M3 20h18',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  cube: 'm12 3 8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5',
  devices:
    'M18 9h2a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM13 15H3V5h13v1M3 19h10',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',
  folder: 'M3 6h6l2 2h10v11H3z',
  layers: 'm12 4 9 5-9 5-9-5zM3 14l9 5 9-5',
  legs: 'M3 10l18-5M6 9.5V20M18 6v14M3 20h18',
  link: 'm10 14 4-4M9 7l2-2a4 4 0 0 1 6 6l-2 2M15 17l-2 2a4 4 0 0 1-6-6l2-2',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
  pencil: 'm4 20 1-4L16 5l3 3L8 19z',
  plus: 'M12 4v16M4 12h16',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  road: 'M8 4 5 20M16 4l3 16M12 5v3M12 11v3M12 17v3',
  ruler: 'M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l3 3M13 6l2 2',
  save: 'M7 18a4 4 0 0 1-.6-7.9A6 6 0 0 1 18 9a4.5 4.5 0 0 1-1 9zM9.5 13l2 2 3.5-3.5',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 15l3-4 3 3 4-5',
  star: 'm12 3 2.6 5.5 6 .8-4.4 4.2 1.1 6-5.3-2.9-5.3 2.9 1.1-6-4.4-4.2 6-.8z',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  swap: 'M4 8h14M15 5l3 3-3 3M20 16H6M9 13l-3 3 3 3',
  talk: 'M4 5h16v11h-9l-4 4v-4H4zM8 9h8M8 12.5h5',
  tool: 'M14.5 6.5a4 4 0 0 1 5-1.3L16.7 8l1.3 2.3 2.9-.1a4 4 0 0 1-5.4 3.5l-7 6.8L4 16l6.9-7a4 4 0 0 1 3.6-2.5z',
  undo: 'M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-4',
  users:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6M18 14.5a6 6 0 0 1 3 5.5',
} as const;
export type IconName = keyof typeof icons;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[name]} />
    </svg>
  );
}
