import { cx } from "@/lib/format";

export type BrandName =
  | "gmail"
  | "calendar"
  | "docs"
  | "slides"
  | "sheets"
  | "drive"
  | "classroom";

const SRC: Record<BrandName, string> = {
  gmail: "/logos/gmail.svg",
  calendar: "/logos/google-calendar.svg",
  docs: "/logos/google-docs.svg",
  slides: "/logos/google-slides.svg",
  sheets: "/logos/google-sheets.svg",
  drive: "/logos/google-drive.svg",
  classroom: "/logos/google-classroom.svg",
};

const LABEL: Record<BrandName, string> = {
  gmail: "Gmail",
  calendar: "Google Calendar",
  docs: "Google Docs",
  slides: "Google Slides",
  sheets: "Google Sheets",
  drive: "Google Drive",
  classroom: "Google Classroom",
};

/** Real app logos in a consistent rounded tile. Decorative by default; pass title for standalone use. */
export default function BrandLogo({
  name,
  size = 32,
  title,
  className,
  flat = false,
}: {
  name: BrandName;
  size?: number;
  title?: string;
  className?: string;
  flat?: boolean;
}) {
  return (
    <span
      className={cx("brand-logo", flat && "brand-logo--flat", className)}
      style={{ width: size, height: size }}
      title={title ?? LABEL[name]}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={SRC[name]}
        alt={title ? `${title} logo` : ""}
        width={size}
        height={size}
        loading="lazy"
        draggable={false}
      />
    </span>
  );
}

export function docBrand(kind: string): BrandName {
  if (kind === "Sheet") return "sheets";
  if (kind === "Slides") return "slides";
  if (kind === "PDF") return "drive";
  return "docs";
}

export function sourceBrand(source: string): BrandName | null {
  if (source === "gmail") return "gmail";
  if (source === "calendar") return "calendar";
  if (source === "docs") return "docs";
  if (source === "classroom") return "classroom";
  return null;
}
