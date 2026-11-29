"use client";

import { useRef, useState, useEffect, useMemo } from "react";
import { LoadingOutlined } from "@ant-design/icons";
import classNames from "classnames";
import api from "../../../utils/api";
import { useFetch } from "../../../hooks/useFetch";
import LoadingSpinner from "../../basic/LoadingSpinner";
import { useGridFilters } from "../../../hooks/useGridFilters";
import { isNotEmptyArray, isNotEmptyObject } from "../../../utils/main.utils";
import CardSkeleton from "./CardSkeleton";
import CardItem from "./components/CardItem";
import EmptyState from "../DynamicTable/components/EmptyState";
import { ErrorApi } from "../../ui/ErrorApi";
import type { DynamicCardProps, CardDataItem, CardResponseType } from "./types";

const DEFAULT_PAGE_SIZE = 20;

function formatCardItem(
  item: CardDataItem,
  hiddenColumns?: string[],
  columnOrder?: string[]
): CardDataItem {
  if (!isNotEmptyArray(hiddenColumns) && !isNotEmptyArray(columnOrder)) {
    return item;
  }

  let info = item.info ? [...item.info] : [];
  if (isNotEmptyArray(hiddenColumns)) {
    info = info.filter((i) => !hiddenColumns!.includes(i.key));
  }
  if (isNotEmptyArray(columnOrder)) {
    const orderMap = new Map(columnOrder!.map((id, idx) => [id, idx]));
    info.sort((a, b) => (orderMap.get(a.key) ?? 9999) - (orderMap.get(b.key) ?? 9999));
  }
  return { ...item, info };
}

function filterStaticRows(rows: CardDataItem[], search: string): CardDataItem[] {
  if (!search) return rows;
  const q = search.toLowerCase();
  return rows.filter(
    (item) =>
      item.title?.toLowerCase().includes(q) ||
      item.info?.some((i) => i.key?.toLowerCase().includes(q) || i.value?.toLowerCase().includes(q))
  );
}

export default function DynamicCard({
  apiData,
  refreshTrigger = 0,
  filterKey,
  className,
  gridClassName,
  pageSize = DEFAULT_PAGE_SIZE,
  rowLayout = "between",
  defaultLinkText = "Click to view details →",
  showHeaderDivider = true,
  classNames: slotClassNames,
  styles: slotStyles,
  onCardClick,
  onLinkClick,
  renderCard,
  renderEmpty,
}: DynamicCardProps) {
  const isStatic = !apiData?.apiUrl;
  const method = apiData?.apiType ?? "get";
  const isBodyMethod = method === "post" || method === "put";

  const [filters, setFilters] = useGridFilters(filterKey);
  const search = filters?.tableSearch || "";

  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<CardDataItem[]>(() =>
    isStatic && Array.isArray(apiData?.rows) ? apiData.rows : []
  );
  const [totalRows, setTotalRows] = useState(() =>
    isStatic ? (apiData?.total ?? apiData?.rows?.length ?? 0) : 0
  );

  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const activeFiltersObj = useMemo(() => {
    if (filters?.isFilterActive === false || !filters?.columnFilters) return {};
    return Object.fromEntries(
      Object.entries(filters.columnFilters).filter(
        ([_, f]: any) => f?.value !== undefined && f?.value !== ""
      )
    );
  }, [filters?.isFilterActive, filters?.columnFilters]);

  const activeFiltersStr = JSON.stringify(activeFiltersObj);
  const hasActiveFilters = activeFiltersStr !== "{}";
  const queryKey = `${search}|${activeFiltersStr}|${refreshTrigger}`;
  const prevQueryKeyRef = useRef(queryKey);

  const fetchOptions = useMemo(() => {
    if (isBodyMethod) {
      return apiData?.params ? { params: apiData.params } : undefined;
    }
    return {
      params: {
        ...(apiData?.params ?? {}),
        page: String(page),
        limit: String(pageSize),
        search,
        ...(hasActiveFilters ? { filters: activeFiltersStr } : {}),
      },
    };
  }, [isBodyMethod, apiData?.params, page, pageSize, search, hasActiveFilters, activeFiltersStr]);

  const fetchBody = useMemo(() => {
    if (!isBodyMethod) return undefined;
    return {
      ...(apiData?.body ?? {}),
      page,
      limit: pageSize,
      ...(search ? { search } : {}),
      ...(hasActiveFilters ? { filters: activeFiltersObj } : {}),
    };
  }, [isBodyMethod, apiData?.body, page, pageSize, search, hasActiveFilters, activeFiltersObj]);

  const response = useFetch<CardResponseType>({
    client: api[method],
    url: apiData?.apiUrl || "",
    dontCall: isStatic,
    options: fetchOptions,
    body: fetchBody,
    onSuccess: (res: any) => {
      if (!isNotEmptyObject(res?.data)) return;
      const { rows: nextRows, totalRows: total, filters: backendFilters, features, columns } = res.data;

      if (total !== undefined) setTotalRows(total);
      if (isNotEmptyArray(nextRows)) {
        setRows((prev) => (page === 1 ? nextRows : [...prev, ...nextRows]));
      } else if (page === 1) {
        setRows([]);
      }

      if (res?.success) {
        setFilters({
          ...(features !== undefined ? { features } : {}),
          ...(columns !== undefined ? { columns } : {}),
          tableCount: total,
          backendFilters,
        });
      }
    },
  });

  // Sync static rows when rows/search change
  useEffect(() => {
    if (!isStatic) return;
    const filtered = filterStaticRows(Array.isArray(apiData?.rows) ? apiData.rows : [], search);
    setRows(filtered);
    setTotalRows(search ? filtered.length : (apiData?.total ?? filtered.length));
  }, [isStatic, apiData?.rows, apiData?.total, search]);

  // Sync loading state to header
  useEffect(() => {
    setFilters({ tableLoading: isStatic ? false : response.loading });
  }, [isStatic, response.loading]);

  // Reset pagination & refetch on search, filter, or external refresh trigger
  useEffect(() => {
    if (prevQueryKeyRef.current === queryKey) return;
    prevQueryKeyRef.current = queryKey;
    if (isStatic) return;
    setRows([]);
    if (page === 1) {
      response.refetch();
    } else {
      setPage(1);
    }
  }, [queryKey]);

  const hasMore = !isStatic && rows.length < totalRows;
  const isLoadingMore = !isStatic && response.loading && page > 1;

  // Infinite scroll observer
  useEffect(() => {
    if (isStatic || !hasMore || !sentinelRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !response.loading) {
          setPage((prev) => prev + 1);
        }
      },
      { root: scrollContainerRef.current, rootMargin: "200px", threshold: 0 }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [isStatic, hasMore, response.loading]);

  if (!isStatic && response.loading && !isNotEmptyArray(rows)) {
    return (
      <div className="h-full w-full overflow-hidden">
        <CardSkeleton
          count={pageSize > 12 ? 12 : pageSize}
          gridClassName={gridClassName || slotClassNames?.grid}
        />
      </div>
    );
  }

  if (!isStatic && response.error && !isNotEmptyArray(rows)) {
    return (
      <div className="h-full w-full flex items-center justify-center p-8">
        <ErrorApi message={response.error} onRetry={response.refetch} />
      </div>
    );
  }

  if ((isStatic || !response.loading) && !isNotEmptyArray(rows)) {
    if (renderEmpty) return <>{renderEmpty()}</>;
    return (
      <div className="h-full w-full flex items-center justify-center p-8">
        <EmptyState msg={response.error || response.data?.message || "No Data Found"} />
      </div>
    );
  }

  return (
    <div
      style={slotStyles?.root}
      className={classNames("h-full w-full flex flex-col min-h-0", slotClassNames?.root, className)}
    >
      <div
        ref={scrollContainerRef}
        style={slotStyles?.scrollContainer}
        className={classNames("flex-1 overflow-y-auto p-4 flex flex-col gap-4", slotClassNames?.scrollContainer)}
      >
        <div
          style={slotStyles?.grid}
          className={classNames(
            "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4",
            slotClassNames?.grid,
            gridClassName
          )}
        >
          {rows.map((item, index) => {
            const formatted = formatCardItem(item, filters?.hiddenColumns, filters?.columnOrder);
            const key = formatted.id ? `card-${formatted.id}-${index}` : `card-${index}`;

            return renderCard ? (
              <div key={key}>{renderCard(formatted, index)}</div>
            ) : (
              <CardItem
                key={key}
                data={formatted}
                index={index}
                rowLayout={rowLayout}
                defaultLinkText={defaultLinkText}
                showHeaderDivider={showHeaderDivider}
                slotClassNames={slotClassNames}
                slotStyles={slotStyles}
                onCardClick={onCardClick}
                onLinkClick={onLinkClick}
              />
            );
          })}
        </div>

        {isLoadingMore && (
          <div className="flex items-center justify-center gap-2 py-6 w-full shrink-0">
            <LoadingSpinner indicator={<LoadingOutlined spin style={{ fontSize: 24 }} />} />
            <span className="text-sm text-[var(--text-secondary,#6b7280)]">Loading more...</span>
          </div>
        )}

        {hasMore && <div ref={sentinelRef} className="h-5 w-full shrink-0" />}

        {!hasMore && isNotEmptyArray(rows) && (
          <div className="flex justify-center py-8 text-xs text-[var(--text-secondary,#6b7280)] w-full shrink-0">
            <span>
              Showing all {rows.length} {totalRows ? `of ${totalRows}` : ""} results
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
