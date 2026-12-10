import React from "react";

interface IconProps {
  size?: number;
  color?: string;
}

const baseProps = (size: number, color: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

export function IconScissors({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <line x1="20" y1="4" x2="8.12" y2="15.88" />
      <line x1="14.47" y1="14.48" x2="20" y2="20" />
      <line x1="8.12" y1="8.12" x2="12" y2="12" />
    </svg>
  );
}

export function IconCalendar({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

export function IconHome({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
    </svg>
  );
}

export function IconClock({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  );
}

export function IconUsers({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

export function IconUser({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export function IconPalette({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="13.5" cy="6.5" r=".5" fill={color} />
      <circle cx="17.5" cy="10.5" r=".5" fill={color} />
      <circle cx="8.5" cy="7.5" r=".5" fill={color} />
      <circle cx="6.5" cy="12.5" r=".5" fill={color} />
      <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.75 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9z" />
    </svg>
  );
}

export function IconGlobe({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="12" cy="12" r="9" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <path d="M12 3a14.5 14.5 0 0 0 0 18 14.5 14.5 0 0 0 0-18" />
    </svg>
  );
}

export function IconShield({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  );
}

export function IconPlus({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

export function IconCheck({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function IconChevronLeft({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

export function IconChevronRight({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

export function IconMapPin({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

export function IconCreditCard({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <line x1="2" y1="10" x2="22" y2="10" />
    </svg>
  );
}

export function IconLogOut({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

export function IconSparkles({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
    </svg>
  );
}

export function IconMenu({ size = 20, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  );
}

export function IconX({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

export function IconArrowRight({ size = 17, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <line x1="5" y1="12" x2="19" y2="12" />
      <polyline points="12 5 19 12 12 19" />
    </svg>
  );
}

export function IconSmartphone({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <rect x="6" y="2" width="12" height="20" rx="2" />
      <line x1="12" y1="18" x2="12.01" y2="18" />
    </svg>
  );
}

export function IconPaw({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <circle cx="7" cy="8.5" r="1.75" />
      <circle cx="11.5" cy="6.5" r="1.75" />
      <circle cx="16.5" cy="8.5" r="1.75" />
      <path d="M12 11.5c-2.8 0-5 2.1-5 4.5 0 1.4 1.1 2.5 2.5 2.5 1 0 1.7-.4 2.5-.4s1.5.4 2.5.4c1.4 0 2.5-1.1 2.5-2.5 0-2.4-2.2-4.5-5-4.5z" />
    </svg>
  );
}

export function IconZap({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

export function IconBriefcase({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
      <line x1="2" y1="13" x2="22" y2="13" />
    </svg>
  );
}

export function IconVideo({ size = 16, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <rect x="2" y="6" width="14" height="12" rx="2" />
      <polygon points="22 8 16 12 22 16 22 8" />
    </svg>
  );
}

export function IconFileText({ size = 18, color = "currentColor" }: IconProps) {
  return (
    <svg {...baseProps(size, color)}>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  );
}



