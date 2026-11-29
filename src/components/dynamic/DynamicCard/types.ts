import type React from "react";
import type { ApiDataType } from "../DynamicTable/types";

// ─── Card Data Shape (from API) ──────────────────────────────────────────────

export type CardStatusColor = "success" | "warning" | "error" | "info" | "neutral";

export interface CardStatusBadge {
  title: string;
  bgColor?: string;
  textColor?: string;
  borderColor?: string;
}

export interface CardInfoItem {
  key: string;
  value: string;
  type?: "TEXT" | "LINK" | "BADGE";
  url?: string;
  target?: "_self" | "_blank" | "_parent" | "_top";
  color?: string;
}

export interface CardDataItem {
  id?: string;
  title: string;
  image?: string;
  imageAlt?: string;
  imageShape?: "rounded" | "circle" | "square";
  status?: string | CardStatusBadge;
  statusColor?: CardStatusColor | string;
  url?: string;
  linkText?: string;
  linkTarget?: "_self" | "_blank" | "_parent" | "_top";
  info: CardInfoItem[];
  [key: string]: any;
}

// ─── API Response ────────────────────────────────────────────────────────────

export interface CardResponseData {
  rows: CardDataItem[];
  totalRows: number;
  pageNumber?: number;
  totalPages?: number;
  pageSize?: number;
  filters?: any;
}

export interface CardResponseType {
  success: boolean;
  message: string;
  data: CardResponseData;
}

// ─── Component Styling & Slots ───────────────────────────────────────────────

export interface DynamicCardClassNames {
  root?: string;
  scrollContainer?: string;
  grid?: string;
  card?: string;
  header?: string;
  image?: string;
  title?: string;
  badge?: string;
  body?: string;
  row?: string;
  key?: string;
  value?: string;
  footer?: string;
  link?: string;
}

export type DynamicCardStyles = Partial<Record<keyof DynamicCardClassNames, React.CSSProperties>>;

// ─── Component Props ─────────────────────────────────────────────────────────

export interface DynamicCardProps {
  apiData: ApiDataType;
  refreshTrigger?: number;
  filterKey: string;
  className?: string;
  gridClassName?: string;
  pageSize?: number;
  rowLayout?: "between" | "grid";
  defaultLinkText?: string;
  showHeaderDivider?: boolean;
  classNames?: DynamicCardClassNames;
  styles?: DynamicCardStyles;
  onCardClick?: (item: CardDataItem, index: number) => void;
  onLinkClick?: (
    url: string,
    item: CardDataItem,
    event: React.MouseEvent<HTMLAnchorElement>
  ) => void;
  renderCard?: (item: CardDataItem, index: number) => React.ReactNode;
  renderEmpty?: () => React.ReactNode;
}
