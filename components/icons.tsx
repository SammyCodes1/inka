type IconProps = { className?: string };

const stroke = {
  width: 16,
  height: 16,
  viewBox: "0 0 16 16",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.5,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

export function DeskIcon(props: IconProps) {
  return (
    <svg {...stroke} className={props.className}>
      <rect x="2" y="2" width="12" height="12" />
      <path d="M2 6h12" />
    </svg>
  );
}

export function InvoiceIcon(props: IconProps) {
  return (
    <svg {...stroke} className={props.className}>
      <path d="M4 2.5h6L13 5.5V13.5H4z" />
      <path d="M10 2.5V6h3.5M6 8.5h5M6 11h3" />
    </svg>
  );
}

export function ClientIcon(props: IconProps) {
  return (
    <svg {...stroke} className={props.className}>
      <circle cx="8" cy="5.5" r="2.25" />
      <path d="M3.5 13.5c.6-2.2 2.3-3.25 4.5-3.25s3.9 1.05 4.5 3.25" />
    </svg>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <svg {...stroke} className={props.className}>
      <circle cx="8" cy="8" r="2" />
      <path d="M8 2.5v1.5M8 12v1.5M2.5 8H4M12 8h1.5M4.1 4.1l1.1 1.1M10.8 10.8l1.1 1.1M11.9 4.1l-1.1 1.1M5.2 10.8l-1.1 1.1" />
    </svg>
  );
}

export function BellIcon(props: IconProps) {
  return (
    <svg {...stroke} className={props.className}>
      <path d="M4 6.5a4 4 0 0 1 8 0c0 2.2.6 3.2 1.2 3.8H2.8C3.4 9.7 4 8.7 4 6.5z" />
      <path d="M6.5 12.2a1.5 1.5 0 0 0 3 0" />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...stroke} className={props.className}>
      <path d="M3 4.5h10M3 8h10M3 11.5h10" />
    </svg>
  );
}

export function CloseIcon(props: IconProps) {
  return (
    <svg {...stroke} className={props.className}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}
