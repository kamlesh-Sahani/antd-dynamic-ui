import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import DynamicCard from "../../src/components/dynamic/DynamicCard";
import { DynamicUIProvider } from "../../src/context/DynamicUIContext";
import api from "../../src/utils/api";

describe("DynamicCard Component", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });
  const sampleRows = [
    {
      id: "1",
      title: "Apex [APX]",
      image: "https://res.cloudinary.com/demo/image/upload/team.png",
      status: {
        title: "ACTIVE",
        bgColor: "#dcfce7",
        textColor: "#166534",
        borderColor: "#166534",
      },
      url: "/dashboard/team/1",
      info: [
        { key: "Team ID", value: "TEAM-0001" },
        { key: "Game & Mode", value: "BGMI • Squad" },
        { key: "Profile", value: "View", type: "LINK" as const, url: "/team/1" },
      ],
    },
    {
      id: "2",
      title: "Rogue [ROG]",
      status: "IN_ACTIVE",
      statusColor: "warning",
      url: "javascript:alert('xss')",
      info: [{ key: "Team ID", value: "TEAM-0002" }],
    },
  ];

  it("renders title, image, status badge, split info rows, and safe link", () => {
    const onLinkClick = vi.fn((_url, _item, e) => e.preventDefault());

    render(
      <DynamicUIProvider>
        <DynamicCard
          filterKey="test-cards"
          apiData={{ rows: sampleRows, total: 2 }}
          classNames={{ card: "custom-card-bg" }}
          onLinkClick={onLinkClick}
        />
      </DynamicUIProvider>
    );

    expect(screen.getByText("Apex [APX]")).toBeInTheDocument();
    expect(screen.getByText("ACTIVE")).toBeInTheDocument();
    expect(screen.getByText("IN_ACTIVE")).toBeInTheDocument();
    expect(screen.getAllByText("Team ID:")).toHaveLength(2);
    expect(screen.getByText("TEAM-0001")).toBeInTheDocument();

    const img = screen.getByRole("img", { name: "Apex [APX]" });
    expect(img).toHaveAttribute("src", "https://res.cloudinary.com/demo/image/upload/team.png");

    // Safe URL renders link; unsafe javascript: URL does not
    const detailLinks = screen.getAllByText("Click to view details →");
    expect(detailLinks).toHaveLength(1);
    expect(detailLinks[0]).toHaveAttribute("href", "/dashboard/team/1");

    fireEvent.click(detailLinks[0]);
    expect(onLinkClick).toHaveBeenCalledTimes(1);
    expect(onLinkClick.mock.calls[0][0]).toBe("/dashboard/team/1");
  });

  it("supports custom renderCard slot", () => {
    render(
      <DynamicUIProvider>
        <DynamicCard
          filterKey="test-custom-cards"
          apiData={{ rows: sampleRows, total: 2 }}
          renderCard={(item) => <div data-testid="custom-card">{item.title} Custom</div>}
        />
      </DynamicUIProvider>
    );

    expect(screen.getByText("Apex [APX] Custom")).toBeInTheDocument();
    expect(screen.getByText("Rogue [ROG] Custom")).toBeInTheDocument();
  });

  it("calls POST card API only once on initial mount even under StrictMode", async () => {
    const postSpy = vi.spyOn(api, "post").mockResolvedValue({
      data: {
        success: true,
        message: "ok",
        data: {
          rows: sampleRows,
          totalRows: 2,
          features: { search: true },
        },
      },
    } as any);

    render(
      <React.StrictMode>
        <DynamicUIProvider>
          <DynamicCard
            filterKey="test-card-single-fetch"
            apiData={{ apiUrl: "/api/v1/team/card/list", apiType: "post" }}
          />
        </DynamicUIProvider>
      </React.StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByText("Apex [APX]")).toBeInTheDocument();
    });

    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(postSpy).toHaveBeenCalledWith(
      "/api/v1/team/card/list",
      { page: 1, limit: 20 },
      expect.objectContaining({ signal: expect.any(AbortSignal) })
    );
  });
});
