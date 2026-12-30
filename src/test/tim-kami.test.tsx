import { existsSync } from "node:fs";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { TimKami } from "@/components/TimKami";

afterEach(cleanup);

it("membuka dialog berisi tim, gambar yang ada, dan tautan Discord yang aman", () => {
  render(<TimKami />);
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Meet the Team" }));
  expect(screen.getByText("namnooo")).toBeTruthy();
  expect(screen.getByText("tMagics Team")).toBeTruthy();
  const tautan = screen.getByRole("link", { name: "Discord tMagics" });
  expect(tautan.getAttribute("href")).toBe("https://discord.gg/QtTuZyf3k");
  expect(tautan.getAttribute("rel")).toContain("noopener");
  for (const img of screen.getByRole("dialog").querySelectorAll("img")) expect(existsSync(`public${img.getAttribute("src")}`)).toBe(true);
});
