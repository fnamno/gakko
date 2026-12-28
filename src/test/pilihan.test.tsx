import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { NativeSelect } from "@/components/ui/native-select";

afterEach(cleanup);

it("memilih dari daftar memanggil onChange dan ikut terkirim di formulir", () => {
  const ubah = vi.fn();
  const { container } = render(
    <form>
      <NativeSelect name="jenis" aria-label="Jenis" onChange={(e) => ubah(e.target.value)}>
        <option value="izin">Izin</option>
        <option value="sakit">Sakit</option>
      </NativeSelect>
    </form>,
  );
  const tombol = screen.getByRole("button", { name: "Jenis" });
  expect(tombol.textContent).toBe("Izin");
  fireEvent.click(tombol);
  fireEvent.click(screen.getByRole("option", { name: "Sakit" }));
  expect(ubah).toHaveBeenCalledWith("sakit");
  expect(tombol.textContent).toBe("Sakit");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(new FormData(container.querySelector("form")!).get("jenis")).toBe("sakit");
});
