"use client";

import { memo, useState, lazy } from "react";
import { Avatar } from "antd";
import type { AvatarCellType } from "../types";

const DynamicFilePreviewer = lazy(() => import("../../DynamicFilePreviewer"));

function AvatarCell({ title, src, subTitle, data, isPreview }: AvatarCellType) {
  const [isOpen, setIsOpen] = useState(false);
  const subtitle = subTitle || data?.subtitle;
  const initials = (title || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p: string) => p[0]?.toUpperCase() || "")
    .join("") || "?";

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      {src ? (
        <img
          src={src}
          alt={title || "avatar"}
          onClick={isPreview ? () => setIsOpen(true) : undefined}
          className={`w-8 h-8 rounded object-cover border border-border shrink-0 ${
            isPreview ? "cursor-pointer hover:opacity-80 transition-opacity" : ""
          }`}
        />
      ) : (
        <Avatar
          size={32}
          className="shrink-0 font-semibold text-xs bg-primary text-white"
        >
          {initials}
        </Avatar>
      )}
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-text-primary text-sm truncate leading-tight">
          {title}
        </div>
        {subtitle && (
          <div className="text-xs text-text-secondary truncate leading-tight mt-0.5">
            {subtitle}
          </div>
        )}
      </div>

      {isPreview && isOpen && src && (
        <DynamicFilePreviewer
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          files={[{ url: src, name: src.split("/").pop()?.split("?")[0] || title || "avatar" }]}
        />
      )}
    </div>
  );
}

export default memo(AvatarCell);
