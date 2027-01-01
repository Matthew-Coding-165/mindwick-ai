"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "@/lib/format";

export interface TabItem {
  id: string;
  label: ReactNode;
  icon?: ReactNode;
  count?: number;
}

export function tabId(baseId: string, id: string): string {
  return `${baseId}-tab-${id}`;
}

export function tabPanelId(baseId: string, id: string): string {
  return `${baseId}-panel-${id}`;
}

/**
 * Accessible segmented tabs (WAI-ARIA tablist with roving tabindex + arrow keys).
 * Render the active panel yourself:
 *   <div role="tabpanel" id={tabPanelId(baseId, value)} aria-labelledby={tabId(baseId, value)} tabIndex={0}>
 */
export default function Tabs({
  items,
  value,
  onChange,
  label,
  baseId,
  className,
}: {
  items: TabItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  baseId: string;
  className?: string;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % items.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    else return;
    event.preventDefault();
    const item = items[next];
    onChange(item.id);
    refs.current[item.id]?.focus();
  }

  return (
    <div className={cx("tabs", className)} role="tablist" aria-label={label}>
      {items.map((item, index) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(node) => {
              refs.current[item.id] = node;
            }}
            type="button"
            role="tab"
            id={tabId(baseId, item.id)}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            className={cx("tab", selected && "is-active")}
            onClick={() => onChange(item.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {item.icon ? (
              <span className="tab-icon" aria-hidden="true">
                {item.icon}
              </span>
            ) : null}
            <span className="tab-label">{item.label}</span>
            {typeof item.count === "number" ? <span className="tab-count">{item.count}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
