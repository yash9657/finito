import Link from "next/link";

/** The mark: an F whose stem is torn paper tape and whose two arms are an equals sign. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="7.5" fill="#ff6b2c" />
      <path
        fill="#fff"
        d="M6.5 5h7v22.5l-1.75-2.5L10 27.5 8.25 25 6.5 27.5ZM16 5h10v5.5H16ZM16 13.5h10V19H16Z"
      />
    </svg>
  );
}

export function Brand({
  href = "/",
  className = "",
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={`brand ${className}`} aria-label="FinFlow home">
      <BrandMark />
      <span>FinFlow</span>
    </Link>
  );
}
