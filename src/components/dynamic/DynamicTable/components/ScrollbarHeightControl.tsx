"use client";

import { useState } from "react";
import { Popover, Slider, Button, Tooltip } from "antd";

const STORAGE_KEY = "dynamic-table-scrollbar-height";
const DEFAULT_HEIGHT = 8;
const MIN_HEIGHT = 6;
const MAX_HEIGHT = 20;

/** Read persisted scrollbar height from localStorage */
export function getScrollbarHeight(): number {
  if (typeof window === "undefined") return DEFAULT_HEIGHT;
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    const val = Number(stored);
    if (!isNaN(val) && val >= MIN_HEIGHT && val <= MAX_HEIGHT) return val;
  }
  return DEFAULT_HEIGHT;
}

/** Persist scrollbar height to localStorage */
function saveScrollbarHeight(height: number) {
  localStorage.setItem(STORAGE_KEY, String(height));
}

/** Inline SVG icon that visually represents a horizontal scrollbar */
function ScrollbarIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
    >
      <path d="M17.3 8.15a1 1 0 0 0-1.55.83v1.52H8.25V8.98a1 1 0 0 0-1.55-.83l-4.25 3a1 1 0 0 0 0 1.7l4.25 3a1 1 0 0 0 1.55-.83v-1.52h7.5v1.52a1 1 0 0 0 1.55.83l4.25-3a1 1 0 0 0 0-1.7l-4.25-3Z" />
    </svg>
  );
}

interface ScrollbarHeightControlProps {
  onApply: (height: number) => void;
  currentHeight: number;
}

export default function ScrollbarHeightControl({ onApply, currentHeight }: ScrollbarHeightControlProps) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(currentHeight);

  const handleApply = () => {
    saveScrollbarHeight(value);
    onApply(value);
    setOpen(false);
  };

  const handleReset = () => {
    setValue(DEFAULT_HEIGHT);
    saveScrollbarHeight(DEFAULT_HEIGHT);
    onApply(DEFAULT_HEIGHT);
    setOpen(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) setValue(currentHeight);
    setOpen(newOpen);
  };

  const content = (
    <div style={{ width: 220 }}>
      <div className="flex items-center gap-2 mb-3">
        <ScrollbarIcon size={20} />
        <span className="text-sm font-semibold text-text-primary">
          Scrollbar Height
        </span>
      </div>

      {/* Live preview bar */}
      <div
        className="rounded-md mb-3 flex items-center justify-center"
        style={{
          background: "var(--background-secondary, #f3f4f6)",
          height: 30,
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          className="rounded-full transition-all"
          style={{
            background: "var(--primary-600, var(--primary))",
            width: "60%",
            height: value,
            opacity: 0.7,
          }}
        />
      </div>

      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-text-secondary">Thin</span>
        <span className="text-xs font-medium text-text-primary">{value}px</span>
        <span className="text-xs text-text-secondary">Thick</span>
      </div>

      <Slider
        min={MIN_HEIGHT}
        max={MAX_HEIGHT}
        value={value}
        onChange={setValue}
        tooltip={{ formatter: (val) => `${val}px` }}
      />

      <div className="flex gap-2 mt-3">
        <Button type="primary" size="small" onClick={handleApply} block>
          Apply
        </Button>
        <Button size="small" onClick={handleReset} block>
          Reset
        </Button>
      </div>
    </div>
  );

  return (
    <Popover
      placement="topRight"
      content={content}
      open={open}
      onOpenChange={handleOpenChange}
      trigger="click"
    >
      <Tooltip
        title="Adjust horizontal scrollbar thickness"
        placement="top"
      >
        <button
          type="button"
          className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
            open
              ? "border-primary-300 bg-primary-100 text-primary-600"
              : "border-primary-200 bg-primary-50 text-primary-600 hover:bg-primary-100 hover:border-primary-300"
          }`}
        >
          <span className="flex items-center text-primary">
            <ScrollbarIcon size={15} />
          </span>
          <span className="hidden sm:inline">Scroll Size</span>
        </button>
      </Tooltip>
    </Popover>
  );
}
