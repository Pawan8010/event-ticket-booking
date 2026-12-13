import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import App from "./App";

describe("Seatly application", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [],
    }));
  });

  it("renders the event discovery homepage", async () => {
    render(<App />);
    expect(await screen.findByRole("heading", { name: /find an event/i })).toBeInTheDocument();
    expect(screen.getByText(/live experiences/i)).toBeInTheDocument();
  });
});
