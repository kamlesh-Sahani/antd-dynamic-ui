"use client";

import React, { memo, useState } from "react";
import classNames from "classnames";
import { isSafeUrl } from "../../../../utils";
import type {
  CardDataItem,
  DynamicCardClassNames,
  DynamicCardStyles,
} from "../types";

interface CardItemProps {
  data: CardDataItem;
  index?: number;
  rowLayout?: "between" | "grid";
  defaultLinkText?: string;
  showHeaderDivider?: boolean;
  slotClassNames?: DynamicCardClassNames;
  slotStyles?: DynamicCardStyles;
  onCardClick?: (item: CardDataItem, index: number) => void;
  onLinkClick?: (
    url: string,
    item: CardDataItem,
    event: React.MouseEvent<HTMLAnchorElement>
  ) => void;
}

const PRESET_BADGE_CLASSES: Record<string, string> = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-700",
  warning: "border-amber-200 bg-amber-50 text-amber-700",
  error: "border-red-200 bg-red-50 text-red-700",
  info: "border-blue-200 bg-blue-50 text-blue-700",
  neutral: "border-slate-200 bg-slate-50 text-slate-700",
};

function resolveBadgeProps(
  status?: CardDataItem["status"],
  statusColor?: string
): { label: string; className: string; style?: React.CSSProperties } | null {
  if (!status) return null;

  if (typeof status === "object") {
    if (!status.title) return null;
    return {
      label: status.title,
      className: "",
      style: {
        backgroundColor: status.bgColor,
        color: status.textColor,
        borderColor: status.borderColor,
      },
    };
  }

  if (statusColor && PRESET_BADGE_CLASSES[statusColor]) {
    return { label: status, className: PRESET_BADGE_CLASSES[statusColor] };
  }

  if (statusColor) {
    return {
      label: status,
      className: "",
      style: {
        borderColor: statusColor,
        color: statusColor,
        backgroundColor: "transparent",
      },
    };
  }

  return {
    label: status,
    className:
      "border-[var(--border,#e5e7eb)] bg-[var(--background-secondary,#f9f8f8)] text-[var(--text-primary,#111827)]",
  };
}

function CardItem({
  data,
  index = 0,
  rowLayout = "between",
  defaultLinkText = "Click to view details →",
  showHeaderDivider = true,
  slotClassNames,
  slotStyles,
  onCardClick,
  onLinkClick,
}: CardItemProps) {
  const {
    title,
    image,
    imageAlt,
    imageShape = "rounded",
    status,
    statusColor,
    url,
    linkText,
    linkTarget = "_self",
    info,
  } = data;

  const [imgFailed, setImgFailed] = useState(false);
  const badge = resolveBadgeProps(status, statusColor);
  const safeCardUrl = url && isSafeUrl(url) ? url : undefined;
  const imageShapeClass =
    imageShape === "circle"
      ? "rounded-full"
      : imageShape === "square"
        ? "rounded-none"
        : "rounded-lg";

  return (
    <div
      onClick={onCardClick ? () => onCardClick(data, index) : undefined}
      style={slotStyles?.card}
      className={classNames(
        "rounded-xl border border-[var(--border,#e5e7eb)] bg-[var(--background,#ffffff)] p-4 flex flex-col min-w-0 shadow-xs transition-colors",
        onCardClick && "cursor-pointer hover:border-[var(--primary)]",
        slotClassNames?.card
      )}
    >
      {/* ─── Header: Optional Image + Title + Optional Status Badge ──── */}
      {(title || (image && !imgFailed) || status) && (
        <div
          style={slotStyles?.header}
          className={classNames(
            "flex items-center justify-between gap-2 min-w-0",
            showHeaderDivider && "pb-3 mb-3 border-b border-[var(--border,#e5e7eb)]",
            !showHeaderDivider && "mb-2",
            slotClassNames?.header
          )}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {image && !imgFailed && isSafeUrl(image) && (
              <img
                src={image}
                alt={imageAlt || title || "Card image"}
                onError={() => setImgFailed(true)}
                style={slotStyles?.image}
                className={classNames(
                  "w-9 h-9 object-cover border border-[var(--border,#e5e7eb)] shrink-0",
                  imageShapeClass,
                  slotClassNames?.image
                )}
              />
            )}
            {title && (
              <div
                style={slotStyles?.title}
                className={classNames(
                  "text-[15px] font-bold text-[var(--text-primary,#111827)] leading-snug tracking-tight truncate",
                  slotClassNames?.title
                )}
                title={title}
              >
                {title}
              </div>
            )}
          </div>

          {badge && (
            <span
              style={{ ...badge.style, ...slotStyles?.badge }}
              className={classNames(
                "px-2.5 py-0.5 rounded-md border text-[11px] font-semibold tracking-wide shrink-0",
                badge.className,
                slotClassNames?.badge
              )}
            >
              {badge.label}
            </span>
          )}
        </div>
      )}

      {/* ─── Key-Value Fields ───────────────────────────────────────── */}
      {info?.length > 0 && (
        <div
          style={slotStyles?.body}
          className={classNames("flex flex-col gap-2 min-w-0 text-sm", slotClassNames?.body)}
        >
          {info.map((item, infoIdx) => {
            const safeItemUrl = item.url && isSafeUrl(item.url) ? item.url : undefined;
            const rowClasses =
              rowLayout === "between"
                ? "flex items-center justify-between gap-3 text-[13px] leading-relaxed min-w-0"
                : "grid grid-cols-[100px_1fr] gap-x-2 text-[13px] leading-relaxed min-w-0";

            return (
              <div
                key={`${item.key}-${infoIdx}`}
                style={slotStyles?.row}
                className={classNames(rowClasses, slotClassNames?.row)}
              >
                <span
                  style={slotStyles?.key}
                  className={classNames(
                    "text-[var(--text-secondary,#6b7280)] font-normal truncate shrink-0",
                    slotClassNames?.key
                  )}
                  title={item.key}
                >
                  {rowLayout === "between" ? `${item.key}:` : `${item.key} -`}
                </span>

                {item.type === "LINK" && safeItemUrl ? (
                  <a
                    href={safeItemUrl}
                    target={item.target || "_self"}
                    rel={item.target === "_blank" ? "noopener noreferrer" : undefined}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onLinkClick) onLinkClick(safeItemUrl, data, e);
                    }}
                    style={slotStyles?.value}
                    className={classNames(
                      "text-[var(--primary,#e62e4d)] font-semibold hover:underline truncate min-w-0",
                      rowLayout === "between" && "text-right",
                      slotClassNames?.value
                    )}
                    title={item.value}
                  >
                    {item.value || "View"}
                  </a>
                ) : item.type === "BADGE" ? (
                  <span
                    style={slotStyles?.value}
                    className={classNames(
                      "px-2 py-0.5 rounded-md border border-[var(--border,#e5e7eb)] bg-[var(--background-secondary,#f9f8f8)] text-[11px] font-semibold text-[var(--text-primary,#111827)] truncate",
                      slotClassNames?.value
                    )}
                    title={item.value}
                  >
                    {item.value || "-"}
                  </span>
                ) : (
                  <span
                    style={slotStyles?.value}
                    className={classNames(
                      "text-[var(--text-primary,#111827)] font-semibold truncate min-w-0",
                      rowLayout === "between" && "text-right",
                      slotClassNames?.value
                    )}
                    title={item.value}
                  >
                    {item.value || "-"}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ─── Optional Footer Action Link ────────────────────────────── */}
      {safeCardUrl && (
        <div
          style={slotStyles?.footer}
          className={classNames("pt-3.5 mt-auto", slotClassNames?.footer)}
        >
          <a
            href={safeCardUrl}
            target={linkTarget}
            rel={linkTarget === "_blank" ? "noopener noreferrer" : undefined}
            style={slotStyles?.link}
            onClick={(e) => {
              e.stopPropagation();
              if (onLinkClick) {
                onLinkClick(safeCardUrl, data, e);
              }
            }}
            className={classNames(
              "text-[var(--primary,#e62e4d)] font-semibold text-sm hover:underline inline-flex items-center gap-1",
              slotClassNames?.link
            )}
          >
            {linkText || defaultLinkText}
          </a>
        </div>
      )}
    </div>
  );
}

export default memo(CardItem);
