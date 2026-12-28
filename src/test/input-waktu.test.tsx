import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Input } from "@/components/ui/input";
import { kisiBulan } from "@/lib/kalender";

afterEach(cleanup);

it("kisi bulan mulai Senin", () => {
  const k = kisiBulan(2026, 11); // 1 Desember 2026 = Selasa
  expect(k.slice(0, 2)).toEqual([null, "2026-12-01"]);
  expect(k.at(-1)).toBe("2026-12-31");
});

it("tanggal dan jam yang dipilih memanggil onChange dan ikut terkirim", () => {
  const ubah = vi.fn();
  const { container } = render(
    <form>
      <Input type="date" name="t" aria-label="Tanggal" defaultValue="2026-12-28" onChange={(e) => ubah(e.target.value)} />
      <Input type="time" name="j" aria-label="Jam" />
    </form>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
  fireEvent.click(screen.getByRole("button", { name: /30 Des 2026/ }));
  expect(ubah).toHaveBeenCalledWith("2026-12-30");

  fireEvent.click(screen.getByRole("button", { name: "Jam" }));
  fireEvent.click(screen.getByRole("button", { name: "Jam 10" }));
  fireEvent.click(screen.getByRole("button", { name: "Menit 55" }));
  fireEvent.click(screen.getByRole("button", { name: "Kurangi satu menit" }));
  fireEvent.click(screen.getByRole("button", { name: "Oke" }));
  const data = new FormData(container.querySelector("form")!);
  expect([data.get("t"), data.get("j")]).toEqual(["2026-12-30", "10:54"]);
});

it("tanggal di luar batas max tidak bisa dipilih", () => {
  render(<Input type="date" aria-label="Tanggal" defaultValue="2026-12-28" max="2026-12-28" />);
  fireEvent.click(screen.getByRole("button", { name: "Tanggal" }));
  expect((screen.getByRole("button", { name: /29 Des 2026/ }) as HTMLButtonElement).disabled).toBe(true);
  expect((screen.getByRole("button", { name: /28 Des 2026/ }) as HTMLButtonElement).disabled).toBe(false);
});
