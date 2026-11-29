import React, { useEffect } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { App } from "antd";
import DynamicHeader from "../../src/components/dynamic/DynamicHeader";
import { DynamicUIProvider } from "../../src/context/DynamicUIContext";
import { useGridFilters } from "../../src/hooks/useGridFilters";

function FilterSeeder({ filterKey }: { filterKey: string }) {
  const [, setFilters] = useGridFilters(filterKey);
  useEffect(() => {
    setFilters({
      features: { search: true, export: { csv: true, excel: true } },
      columns: [{ id: "name", title: "Name" }],
    });
  }, [setFilters]);
  return null;
}

describe("DynamicHeader Component", () => {
  it("keeps desktop header intact and renders responsive mobile controls cleanly", () => {
    const filterKey = "test-header-responsive";
    const onRefresh = vi.fn();

    const { container } = render(
      <App>
        <DynamicUIProvider>
          <FilterSeeder filterKey={filterKey} />
          <DynamicHeader
            title="Teams"
            filterKey={filterKey}
            searchPlaceholder="Search teams..."
            onRefresh={onRefresh}
            rightSection={<button type="button">Create Team</button>}
          />
        </DynamicUIProvider>
      </App>
    );

    expect(screen.getAllByText("Teams")).toHaveLength(2);
    expect(screen.getAllByPlaceholderText("Search teams...")).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Create Team" })).toHaveLength(2);

    expect(container.querySelector(".hidden.md\\:flex")).toBeInTheDocument();
    expect(container.querySelector(".flex.md\\:hidden.flex-col")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "More table options" }));
    expect(screen.getByText("Column Settings")).toBeInTheDocument();
    expect(screen.getByText("Export CSV")).toBeInTheDocument();
    expect(screen.getByText("Export Excel")).toBeInTheDocument();
  });

  it("hides mobile title when showMobileTitle is false while keeping desktop title", () => {
    const filterKey = "test-header-no-mobile-title";

    const { container } = render(
      <App>
        <DynamicUIProvider>
          <FilterSeeder filterKey={filterKey} />
          <DynamicHeader
            title="Games"
            showMobileTitle={false}
            filterKey={filterKey}
            searchPlaceholder="Search games..."
            onRefresh={vi.fn()}
            rightSection={<button type="button">Add Game</button>}
          />
        </DynamicUIProvider>
      </App>
    );

    // Title renders only once (inside the desktop header, not the mobile header)
    expect(screen.getAllByText("Games")).toHaveLength(1);
    const mobileHeader = container.querySelector(".flex.md\\:hidden.flex-col");
    expect(mobileHeader).toBeInTheDocument();
    expect(mobileHeader).not.toHaveTextContent("Games");
    expect(screen.getAllByPlaceholderText("Search games...")).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: "Add Game" })).toHaveLength(2);
  });

  it("hides mobile rightSection when showMobileActions is false while keeping desktop actions", () => {
    const filterKey = "test-header-no-mobile-actions";

    const { container } = render(
      <App>
        <DynamicUIProvider>
          <FilterSeeder filterKey={filterKey} />
          <DynamicHeader
            title="Team"
            showMobileTitle={false}
            showMobileActions={false}
            filterKey={filterKey}
            searchPlaceholder="Search teams..."
            rightSection={<button type="button">Create Team</button>}
          />
        </DynamicUIProvider>
      </App>
    );

    const mobileHeader = container.querySelector(".flex.md\\:hidden.flex-col");
    expect(mobileHeader).toBeInTheDocument();
    expect(mobileHeader).not.toHaveTextContent("Create Team");
    // Desktop header still renders Create Team once
    expect(screen.getAllByRole("button", { name: "Create Team" })).toHaveLength(1);
  });

  it("omits mobile header container when mobile title, actions, search, and utilities are all disabled", () => {
    const { container } = render(
      <App>
        <DynamicUIProvider>
          <DynamicHeader
            title="Games"
            showMobileTitle={false}
            showMobileActions={false}
            filterKey="test-header-empty-mobile"
            rightSection={<button type="button">Add Game</button>}
          />
        </DynamicUIProvider>
      </App>
    );

    expect(container.querySelector(".flex.md\\:hidden.flex-col")).not.toBeInTheDocument();
    expect(screen.getByText("Games")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add Game" })).toBeInTheDocument();
  });
});
