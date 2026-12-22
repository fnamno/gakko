import { describe, expect, it } from "vitest";
import { PILIHAN_RADIUS, RADIUS_BAWAAN, jarakMeter } from "./lokasi";

describe("lokasi absen mandiri", () => {
  it("titik yang sama berjarak 0 m", () => {
    expect(jarakMeter({ lat: -6.2, lng: 106.8 }, { lat: -6.2, lng: 106.8 })).toBe(0);
  });

  it("selisih 0,001° lintang ≈ 111 m (di luar radius 100 m)", () => {
    const j = jarakMeter({ lat: -6.2, lng: 106.8 }, { lat: -6.201, lng: 106.8 });
    expect(Math.round(j)).toBe(111);
    expect(j).toBeGreaterThan(RADIUS_BAWAAN);
  });

  it("radius bawaan 100 m termasuk pilihan guru", () => {
    expect(PILIHAN_RADIUS).toContain(RADIUS_BAWAAN);
  });
});
