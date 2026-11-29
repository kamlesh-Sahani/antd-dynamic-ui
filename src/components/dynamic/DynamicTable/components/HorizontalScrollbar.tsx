"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";

interface HorizontalScrollbarProps {
  tableRootRef: React.RefObject<HTMLDivElement | null>;
  height: number;
  enabled: boolean;
  syncKey: string;
}

/**
 * Always-visible horizontal scrollbar rendered inside `.ant-table-container`
 * for non-virtual tables so macOS overlay scrollbars never hide overflow affordance.
 */
export default function HorizontalScrollbar({
  tableRootRef,
  height,
  enabled,
  syncKey,
}: HorizontalScrollbarProps) {
  const [containerEl, setContainerEl] = useState<HTMLElement | null>(null);
  const [metrics, setMetrics] = useState({ thumbPct: 100, leftPct: 0, overflow: false });
  const trackRef = useRef<HTMLDivElement | null>(null);
  const bodyElRef = useRef<HTMLElement | null>(null);

  const updateMetrics = useCallback(() => {
    const bodyEl = bodyElRef.current;
    if (!bodyEl) return;
    const { scrollWidth, clientWidth, scrollLeft } = bodyEl;
    const overflow = scrollWidth - clientWidth >= 5;
    if (!overflow || scrollWidth <= 0) {
      setMetrics({ thumbPct: 100, leftPct: 0, overflow: false });
      return;
    }
    const thumbPct = Math.max((clientWidth / scrollWidth) * 100, 8);
    const maxScroll = scrollWidth - clientWidth;
    const maxLeftPct = 100 - thumbPct;
    const leftPct = maxScroll > 0 ? (scrollLeft / maxScroll) * maxLeftPct : 0;
    setMetrics({ thumbPct, leftPct, overflow: true });
  }, []);

  useEffect(() => {
    if (!enabled || !tableRootRef.current) {
      setContainerEl(null);
      bodyElRef.current = null;
      return;
    }

    const root = tableRootRef.current;
    const container = root.querySelector<HTMLElement>(".ant-table-container");
    const body = root.querySelector<HTMLElement>(".ant-table-body");
    bodyElRef.current = body;
    setContainerEl(container);

    if (!body) return;
    updateMetrics();

    body.addEventListener("scroll", updateMetrics, { passive: true });
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(updateMetrics);
      ro.observe(body);
    }

    return () => {
      body.removeEventListener("scroll", updateMetrics);
      ro?.disconnect();
    };
  }, [enabled, tableRootRef, syncKey, updateMetrics]);

  const handleTrackClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const bodyEl = bodyElRef.current;
    const trackEl = trackRef.current;
    if (!bodyEl || !trackEl || e.target !== trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    const clickRatio = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1);
    const maxScroll = bodyEl.scrollWidth - bodyEl.clientWidth;
    bodyEl.scrollLeft = clickRatio * maxScroll;
  };

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const bodyEl = bodyElRef.current;
    const trackEl = trackRef.current;
    if (!bodyEl || !trackEl) return;

    const startX = e.clientX;
    const startScrollLeft = bodyEl.scrollLeft;
    const maxScroll = bodyEl.scrollWidth - bodyEl.clientWidth;
    const trackWidth = trackEl.getBoundingClientRect().width;
    const thumbWidth = (metrics.thumbPct / 100) * trackWidth;
    const availableTrack = Math.max(trackWidth - thumbWidth, 1);

    const onMove = (moveEvent: PointerEvent) => {
      const deltaX = moveEvent.clientX - startX;
      bodyEl.scrollLeft = startScrollLeft + (deltaX / availableTrack) * maxScroll;
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  if (!enabled || !containerEl || !metrics.overflow) return null;

  return createPortal(
    <div
      ref={trackRef}
      role="scrollbar"
      aria-orientation="horizontal"
      aria-valuenow={Math.round(metrics.leftPct)}
      onClick={handleTrackClick}
      style={{ height: `${height}px` }}
      className="relative w-full shrink-0 bg-black/5 rounded-full cursor-pointer select-none overflow-hidden"
    >
      <div
        onPointerDown={handleThumbPointerDown}
        style={{
          width: `${metrics.thumbPct}%`,
          left: `${metrics.leftPct}%`,
          backgroundColor: "var(--primary, #e05d44)",
        }}
        className="absolute top-0 bottom-0 rounded-full cursor-grab active:cursor-grabbing transition-opacity hover:opacity-90"
      />
    </div>,
    containerEl
  );
}
