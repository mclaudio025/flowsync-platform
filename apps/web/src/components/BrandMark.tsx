import Link from "next/link";

/**
 * Grounded cartographic brand mark — flat charcoal tile with crisp pin/compass glyph.
 * Zero gradient boxes, zero sparkle icons.
 */
export function BrandMark({
  href = "/",
  size = 28,
}: {
  href?: string;
  size?: number;
}) {
  return (
    <Link
      href={href}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "10px",
        textDecoration: "none",
        color: "#161614",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: "8px",
          backgroundColor: "#161614",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        <svg
          width={Math.round(size * 0.58)}
          height={Math.round(size * 0.58)}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#F7F6F2"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 10c0 5.5-8 11-8 11s-8-5.5-8-11a8 8 0 1 1 16 0Z" />
          <circle cx="12" cy="10" r="2.75" fill="#157F56" stroke="#157F56" />
        </svg>
      </span>
      <span
        style={{
          fontFamily: "var(--fs-font-display)",
          fontSize: "17px",
          fontWeight: 600,
          letterSpacing: "-0.025em",
          color: "#161614",
        }}
      >
        FlowSyncApps
      </span>
    </Link>
  );
}
