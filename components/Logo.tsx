import Link from "next/link";
import { cx } from "@/lib/format";

export default function Logo({
  href = "/",
  light = false,
  compact = false,
}: {
  href?: string;
  light?: boolean;
  compact?: boolean;
}) {
  return (
    <Link href={href} className={cx("logo", light && "logo--light", compact && "logo--compact")} aria-label="MindWick home">
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="32" height="32" fill="none">
          <rect className="logo-bg" width="32" height="32" rx="10" />
          <circle className="logo-dot" cx="9.5" cy="16" r="3.4" />
          <path
            className="logo-arc"
            d="M17 10.2c3 1.3 5 3.3 5 5.8s-2 4.5-5 5.8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {!compact && (
        <span className="logo-word">
          MindWick<span className="logo-period" aria-hidden="true">.</span>
        </span>
      )}
    </Link>
  );
}
