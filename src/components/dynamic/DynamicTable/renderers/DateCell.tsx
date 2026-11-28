"use client";

import { memo } from "react";
import { Tooltip } from "antd";
import type { DateCellType } from "../types";

function DateCell({ title, data, color, fontSize }: DateCellType) {
  const display = title || (data?.iso ? new Date(data.iso).toLocaleString() : "-");
  const tooltipTitle = data?.iso ? new Date(data.iso).toLocaleString() : undefined;

  const content = (
    <span
      style={{
        color: color || "var(--text-secondary)",
        fontSize: fontSize ?? "inherit",
        fontWeight: 500,
        lineHeight: 1.4,
        whiteSpace: "nowrap",
      }}
    >
      {display}
    </span>
  );

  return tooltipTitle ? <Tooltip title={tooltipTitle}>{content}</Tooltip> : content;
}

export default memo(DateCell);
