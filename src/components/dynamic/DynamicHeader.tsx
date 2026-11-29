"use client";

import { ChangeEvent, Suspense, useEffect, useState, lazy } from "react";
import { Input, Tooltip, App, Dropdown, type MenuProps } from "antd";
import { ReloadOutlined, MoreOutlined } from "@ant-design/icons";
import CsvIcon from "../../icons/CsvIcon";
import ExcelIcon from "../../icons/ExcelIcon";
import { useGridFilters } from "../../hooks/useGridFilters";
import ButtonField from "../basic/ButtonField";
import { isFunction, isNotEmptyArray } from "../../utils/main.utils";

const FilterDrawer = lazy(() => import("./FilterDrawer"));
const ColumnDrawer = lazy(() => import("./ColumnDrawer"));
const DownloadModal = lazy(() => import("./DownloadModal"));
import classNames from "classnames";
import { IoIosArrowForward } from "react-icons/io";
import { AiFillSetting } from "react-icons/ai";
import { FaFilter } from "react-icons/fa";

export interface DynamicHeaderProps {
  filterKey: string;
  title: string;
  showMobileTitle?: boolean;
  showMobileActions?: boolean;
  searchPlaceholder?: string;
  actionButton?: React.ReactNode;
  leftSection?: React.ReactNode;
  rightSection?: React.ReactNode;
  onRefresh?: () => void;
  onTitleClick?: () => void;
  subTitles?: string[];
  className?: string;
  searchClassName?: string;
}

const DynamicHeader: React.FC<DynamicHeaderProps> = ({
  filterKey,
  title,
  showMobileTitle = true,
  showMobileActions = true,
  searchPlaceholder = "Search here",
  actionButton: _actionButton,
  leftSection,
  rightSection,
  onRefresh,
  onTitleClick,
  subTitles = [],
  className,
  searchClassName,
}) => {
  const { message: _message } = App.useApp();
  const [filters, setFilters] = useGridFilters<any>(filterKey);
  const [searchValue, setSearchValue] = useState<string>(() => filters?.tableSearch || "");
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [isColumnDrawerOpen, setIsColumnDrawerOpen] = useState(false);
  const [exportModalState, setExportModalState] = useState<{
    open: boolean;
    format: "csv" | "excel" | null;
  }>({ open: false, format: null });

  useEffect(() => {
    const storeSearch = filters?.tableSearch ?? "";
    if (storeSearch !== searchValue && storeSearch === "") {
      setSearchValue("");
    }
  }, [filters?.tableSearch]);

  const activeFilterCount =
    filters?.isFilterActive !== false && filters?.columnFilters
      ? Object.values(filters.columnFilters).filter(
          (f: any) => f?.value !== undefined && f?.value !== ""
        ).length
      : 0;

  const hiddenColumnsCount = filters?.hiddenColumns?.length || 0;

  const hasColumns = isNotEmptyArray(filters?.columns);
  const hasFilters = isNotEmptyArray(filters?.backendFilters) || hasColumns;
  const hasCsvExport = Boolean(filters?.features?.export?.csv);
  const hasExcelExport = Boolean(filters?.features?.export?.excel);
  const hasRefresh = isFunction(onRefresh) || isFunction(filters?.refresh);

  const onSearchChange = (e: ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchValue(val);
    if (val === "") {
      setFilters({ tableSearch: "" });
    }
  };

  const onSearch = (value: string) => {
    setFilters({ tableSearch: value });
  };

  const handleExportClick = (format: "csv" | "excel") => {
    setExportModalState({ open: true, format });
  };

  const refreshHandler = () => {
    if (onRefresh) {
      onRefresh();
    }
    if (filters?.refresh) {
      filters.refresh();
    }
  };

  const handleTitleClick = () => {
    if (onTitleClick) {
      onTitleClick();
    } else if (typeof window !== "undefined") {
      window.history.back();
    }
  };

  const mobileOverflowItems: MenuProps["items"] = [];
  if (hasColumns) {
    mobileOverflowItems.push({
      key: "columns",
      icon: <AiFillSetting className="text-[14px]" />,
      label:
        hiddenColumnsCount > 0
          ? `Column Settings (${hiddenColumnsCount} hidden)`
          : "Column Settings",
      onClick: () => setIsColumnDrawerOpen(true),
    });
  }
  if (hasCsvExport) {
    mobileOverflowItems.push({
      key: "csv",
      icon: <CsvIcon className="text-primary w-4 h-4" />,
      label: "Export CSV",
      onClick: () => handleExportClick("csv"),
    });
  }
  if (hasExcelExport) {
    mobileOverflowItems.push({
      key: "excel",
      icon: <ExcelIcon className="text-primary w-4 h-4" />,
      label: "Export Excel",
      onClick: () => handleExportClick("excel"),
    });
  }

  const hasMobileTitle = showMobileTitle && (Boolean(title) || isNotEmptyArray(subTitles));
  const hasMobileUtilities = hasFilters || hasRefresh || mobileOverflowItems.length > 0;

  const mobileUtilities = hasMobileUtilities ? (
    <div className="flex items-center gap-1.5 shrink-0">
      {hasFilters && (
        <ButtonField
          aria-label="Open table filters"
          icon={<FaFilter className="text-text-primary text-[13px]" />}
          className={classNames(
            "relative bg-secondary border-border rounded-lg h-[34px] w-[36px] flex items-center justify-center p-0 shadow-xs",
            { "bg-primary-50 border-primary-200 text-primary-600": activeFilterCount > 0 }
          )}
          onClick={() => setIsFilterDrawerOpen(true)}
        >
          {activeFilterCount > 0 && (
            <span className="absolute -top-1 -right-1 flex items-center justify-center bg-primary text-background rounded-full text-[9px] w-3.5 h-3.5 font-bold">
              {activeFilterCount}
            </span>
          )}
        </ButtonField>
      )}

      {hasRefresh && (
        <ButtonField
          aria-label="Refresh"
          icon={<ReloadOutlined className="text-text-primary text-[15px]" />}
          className="bg-secondary border-border rounded-lg h-[34px] w-[36px] flex items-center justify-center p-0 shadow-xs"
          onClick={refreshHandler}
          loading={filters?.tableLoading}
        />
      )}

      {mobileOverflowItems.length > 0 && (
        <Dropdown menu={{ items: mobileOverflowItems }} trigger={["click"]} placement="bottomRight">
          <ButtonField
            aria-label="More table options"
            icon={<MoreOutlined className="text-text-primary text-[16px]" />}
            className="relative bg-secondary border-border rounded-lg h-[34px] w-[36px] flex items-center justify-center p-0 shadow-xs"
          >
            {hiddenColumnsCount > 0 && (
              <span className="absolute -top-1 -right-1 flex items-center justify-center bg-danger text-white rounded-full text-[9px] w-3.5 h-3.5 font-bold">
                {hiddenColumnsCount}
              </span>
            )}
          </ButtonField>
        </Dropdown>
      )}
    </div>
  ) : null;

  const mobileSearch = filters?.features?.search ? (
    <div
      className={classNames(
        hasMobileTitle || leftSection ? "w-full" : "flex-1 min-w-0",
        searchClassName
      )}
    >
      <Input.Search
        placeholder={searchPlaceholder}
        enterButton
        className="w-full bg-secondary border-border rounded-lg hover:border-primary focus:border-primary transition-colors"
        onChange={onSearchChange}
        onSearch={onSearch}
        value={searchValue}
        allowClear
      />
    </div>
  ) : null;

  const hasMobileHeaderContent = Boolean(
    hasMobileTitle ||
      leftSection ||
      mobileSearch ||
      mobileUtilities ||
      (showMobileActions && rightSection)
  );

  return (
    <>
      {/* ─── Desktop Header (Unchanged Original Layout) ────────────────────── */}
      <div
        className={classNames(
          "hidden md:flex items-center justify-between px-6 py-4 border-b border-border bg-background",
          className
        )}
      >
        {/* Left Side: Title & Search */}
        <div className="flex items-center gap-6 flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[20px] font-bold text-text-primary m-0 leading-none flex items-center gap-3">
              {isNotEmptyArray(subTitles) ? (
                <>
                  <span className="flex gap-2 items-center">
                    <span
                      className="text-primary cursor-pointer hover:text-primary-hover transition-colors"
                      onClick={handleTitleClick}
                    >
                      {title}
                    </span>
                    <IoIosArrowForward className="text-text-secondary" size={18} />
                    <span className="text-text-primary">{subTitles[0]}</span>
                  </span>
                </>
              ) : (
                title
              )}
            </h1>
            {leftSection}
          </div>
        </div>

        {/* Right Side: Actions */}
        <div className="flex items-center gap-3">
          {filters?.features?.search && (
            <div className={classNames("w-[240px]", searchClassName)}>
              <Input.Search
                placeholder={searchPlaceholder}
                enterButton
                className="bg-secondary border-border rounded-lg hover:border-primary focus:border-primary transition-colors"
                onChange={onSearchChange}
                onSearch={onSearch}
                value={searchValue}
                allowClear
              />
            </div>
          )}

          {rightSection}

          {/* Export buttons — driven entirely by backend features */}
          {(hasCsvExport || hasExcelExport) && (
            <div className="flex items-center gap-3">
              {hasCsvExport && (
                <Tooltip title="Export CSV">
                  <button
                    type="button"
                    aria-label="Export table as CSV"
                    className="p-0 border-none bg-transparent cursor-pointer flex items-center justify-center hover:opacity-80 active:scale-95 transition-all outline-none focus-visible:outline-2 focus-visible:outline-primary rounded"
                    onClick={() => handleExportClick("csv")}
                  >
                    <CsvIcon className="text-primary w-[20px] h-[26px]" />
                  </button>
                </Tooltip>
              )}
              {hasExcelExport && (
                <Tooltip title="Export Excel">
                  <button
                    type="button"
                    aria-label="Export table as Excel"
                    className="p-0 border-none bg-transparent cursor-pointer flex items-center justify-center hover:opacity-80 active:scale-95 transition-all outline-none focus-visible:outline-2 focus-visible:outline-primary rounded"
                    onClick={() => handleExportClick("excel")}
                  >
                    <ExcelIcon className="text-primary w-[26px] h-[26px]" />
                  </button>
                </Tooltip>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            {/* Columns/Settings Button */}
            {hasColumns && (
              <Tooltip title="Settings">
                <ButtonField
                  aria-label="Customize table columns"
                  icon={<AiFillSetting className="text-text-primary text-[15px] flex items-center justify-center" />}
                  className={classNames(
                    "bg-secondary border-border hover:bg-secondary/80 transition-colors duration-200 rounded-lg h-[34px] w-[40px] flex items-center justify-center p-0 shadow-sm",
                    {
                      "bg-primary-50 border-primary-200 text-primary-600": hiddenColumnsCount > 0,
                    }
                  )}
                  onClick={() => setIsColumnDrawerOpen(true)}
                >
                  {hiddenColumnsCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex items-center justify-center bg-danger text-white rounded-full text-[9px] w-3.5 h-3.5 font-bold">
                      {hiddenColumnsCount}
                    </span>
                  )}
                </ButtonField>
              </Tooltip>
            )}

            {/* Filters Button */}
            {hasFilters && (
              <Tooltip title="Filters">
                <ButtonField
                  aria-label="Open table filters"
                  icon={<FaFilter className="text-text-primary text-[15px] flex items-center justify-center" />}
                  className={classNames(
                    "bg-secondary border-border hover:bg-secondary/80 transition-colors duration-200 rounded-lg h-[34px] w-[40px] flex items-center justify-center p-0 shadow-sm",
                    {
                      "bg-primary-50 border-primary-200 text-primary-600": activeFilterCount > 0,
                    }
                  )}
                  onClick={() => setIsFilterDrawerOpen(true)}
                >
                  {activeFilterCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex items-center justify-center bg-primary text-background rounded-full text-[9px] w-3.5 h-3.5 font-bold">
                      {activeFilterCount}
                    </span>
                  )}
                </ButtonField>
              </Tooltip>
            )}

            {hasRefresh && (
              <Tooltip title="Refresh">
                <ButtonField
                  aria-label="Refresh"
                  icon={<ReloadOutlined className="text-text-primary text-lg flex items-center justify-center" />}
                  className="bg-secondary border-border hover:bg-secondary/80 transition-colors duration-200 rounded-lg h-[34px] w-[40px] flex items-center justify-center p-0 shadow-sm"
                  onClick={refreshHandler}
                  loading={filters?.tableLoading}
                />
              </Tooltip>
            )}
          </div>
        </div>
      </div>

      {/* ─── Mobile Header (Responsive Stack + Compact Utilities) ──────────── */}
      {hasMobileHeaderContent && (
        <div
          className={classNames(
            "flex md:hidden flex-col gap-3 px-4 py-3 border-b border-border bg-background",
            className
          )}
        >
          {hasMobileTitle || leftSection ? (
            <>
              <div className="flex items-center justify-between gap-2 min-w-0">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {hasMobileTitle && (
                    <h1 className="text-[18px] font-bold text-text-primary m-0 leading-tight flex items-center gap-2 min-w-0 truncate">
                      {isNotEmptyArray(subTitles) ? (
                        <span className="flex gap-1.5 items-center min-w-0 truncate">
                          <span
                            className="text-primary cursor-pointer hover:text-primary-hover transition-colors shrink-0"
                            onClick={handleTitleClick}
                          >
                            {title}
                          </span>
                          <IoIosArrowForward className="text-text-secondary shrink-0" size={16} />
                          <span className="text-text-primary truncate">{subTitles[0]}</span>
                        </span>
                      ) : (
                        <span className="truncate">{title}</span>
                      )}
                    </h1>
                  )}
                  {leftSection}
                </div>

                {mobileUtilities}
              </div>

              {mobileSearch}
            </>
          ) : (
            (mobileSearch || mobileUtilities) && (
              <div
                className={classNames("flex items-center gap-2 w-full min-w-0", {
                  "justify-end": !mobileSearch,
                })}
              >
                {mobileSearch}
                {mobileUtilities}
              </div>
            )
          )}

          {showMobileActions && rightSection && (
            <div className="flex flex-wrap items-center gap-2 w-full">
              {rightSection}
            </div>
          )}
        </div>
      )}

      {isFilterDrawerOpen && (
        <Suspense fallback={null}>
          <FilterDrawer
            isOpen={isFilterDrawerOpen}
            onClose={() => setIsFilterDrawerOpen(false)}
            filterKey={filterKey}
          />
        </Suspense>
      )}
      {isColumnDrawerOpen && (
        <Suspense fallback={null}>
          <ColumnDrawer
            isOpen={isColumnDrawerOpen}
            onClose={() => setIsColumnDrawerOpen(false)}
            filterKey={filterKey}
          />
        </Suspense>
      )}
      {exportModalState.open && (
        <Suspense fallback={null}>
          <DownloadModal
            open={exportModalState.open}
            onClose={() => setExportModalState({ ...exportModalState, open: false })}
            format={exportModalState.format}
            filterKey={filterKey}
          />
        </Suspense>
      )}
    </>
  );
};

export default DynamicHeader;
