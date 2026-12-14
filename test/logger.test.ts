import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logger";

function tangkapOutput() {
  const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  return { log, warn, error };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("logger", () => {
  it("menyembunyikan nilai untuk kunci sensitif", () => {
    const { log } = tangkapOutput();
    logger.info("pesan aman", {
      token: "rahasia",
      password: "sandi",
      authorization: "Bearer abc",
      cookie: "koes_session=x",
      aman: "oke",
    });

    const json = log.mock.calls[0]?.[0] ?? "";
    expect(json).toContain("[disembunyikan]");
    expect(json).not.toContain("rahasia");
    expect(json).not.toContain("sandi");
    expect(json).not.toContain("Bearer abc");
    expect(json).toContain("oke");
  });

  it("mencetak level warn dan error", () => {
    const { warn, error } = tangkapOutput();
    logger.warn("hati-hati");
    logger.error("gagal");
    expect(warn).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledTimes(1);
  });
});