import { afterEach, describe, expect, it, vi } from "vitest";
import { StudioClient, studioAccessStatus } from "@/lib/server/studio.server";

const ORIGIN = "https://studio.example.test";
function configure() {
  // Synthetic credentials only; no real token is stored in tests.
  vi.stubEnv("STUDIO_ACCESS_ORIGIN", ORIGIN);
  vi.stubEnv("STUDIO_ACCESS_CLIENT_ID", "test-client-id");
  vi.stubEnv("STUDIO_ACCESS_CLIENT_SECRET", "test-client-secret");
}
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("Studio automatic Cloudflare Access authentication", () => {
  it("authenticates both the health probe and catalog request without returning credentials", async () => {
    configure();
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json({ ok: true, name: "CloneStudio" }))
      .mockResolvedValueOnce(Response.json({ projects: [{ id: "project-1", name: "Agenda", files: ["private"] }] }));
    vi.stubGlobal("fetch", fetcher);
    const client = new StudioClient(ORIGIN, ["studio.example.test"]);
    await client.health();
    const result = await client.listApps();
    expect(result.count).toBe(1);
    expect(JSON.stringify(result)).not.toContain("test-client");
    expect(JSON.stringify(result)).not.toContain("private");
    expect(fetcher).toHaveBeenCalledTimes(2);
    for (const [url, init] of fetcher.mock.calls) {
      expect(String(url)).toMatch(/^https:\/\/studio\.example\.test\/api\/(health|projects)$/);
      expect(init).toMatchObject({ redirect: "manual", headers: { "CF-Access-Client-Id": "test-client-id", "CF-Access-Client-Secret": "test-client-secret" } });
    }
    expect(studioAccessStatus(ORIGIN)).toBe("ready");
  });
  it("keeps authentication headers on POST alongside JSON headers", async () => {
    configure();
    const fetcher = vi.fn().mockResolvedValue(Response.json({ project: { id: "created" } }));
    vi.stubGlobal("fetch", fetcher);
    await new StudioClient(ORIGIN, ["studio.example.test"]).create("Criar agenda de consultas");
    expect(fetcher).toHaveBeenCalledWith(`${ORIGIN}/api/projects`, expect.objectContaining({ method: "POST", headers: {
      "CF-Access-Client-Id": "test-client-id", "CF-Access-Client-Secret": "test-client-secret", "Content-Type": "application/json",
    } }));
  });
  it("fails before a network call when credentials are missing or incomplete", async () => {
    configure(); vi.stubEnv("STUDIO_ACCESS_CLIENT_SECRET", "");
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    expect(studioAccessStatus(ORIGIN)).toBe("missing");
    await expect(new StudioClient(ORIGIN, ["studio.example.test"]).health()).rejects.toThrow(/campos seguros/);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("never leaks credentials to another allowlisted host or port", async () => {
    configure(); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    for (const address of ["https://other.example.test", `${ORIGIN}:8443`]) {
      expect(studioAccessStatus(address)).toBe("mismatch");
      await expect(new StudioClient(address, ["studio.example.test", "other.example.test"]).health()).rejects.toThrow(/não corresponde/);
    }
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("does not send remote credentials to a loopback service", async () => {
    configure(); const fetcher = vi.fn().mockResolvedValue(Response.json({ ok: true })); vi.stubGlobal("fetch", fetcher);
    await new StudioClient("http://127.0.0.1:8787").health();
    expect(fetcher).toHaveBeenCalledWith("http://127.0.0.1:8787/api/health", expect.objectContaining({ headers: {} }));
    expect(studioAccessStatus("http://127.0.0.1:8787")).toBe("local");
  });
  it("refuses redirects and denied credentials without echoing the response or following login", async () => {
    configure(); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    for (const status of [302, 401, 403]) {
      fetcher.mockResolvedValueOnce(new Response("test-client-secret", { status, headers: { Location: "https://login.example.test" } }));
      await expect(new StudioClient(ORIGIN, ["studio.example.test"]).health()).rejects.toThrow(/Service Auth/);
    }
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
  it("rejects unsafe credential configuration before sending any request", async () => {
    configure(); const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    for (const origin of ["http://studio.example.test", `${ORIGIN}/api`, `${ORIGIN}?token=x`, "https://user:pass@studio.example.test"]) {
      vi.stubEnv("STUDIO_ACCESS_ORIGIN", origin);
      expect(studioAccessStatus(ORIGIN)).toBe("invalid");
    }
    vi.stubEnv("STUDIO_ACCESS_ORIGIN", ORIGIN);
    vi.stubEnv("STUDIO_ACCESS_CLIENT_SECRET", "bad\r\nheader");
    await expect(new StudioClient(ORIGIN, ["studio.example.test"]).health()).rejects.toThrow(/inválida/);
    expect(fetcher).not.toHaveBeenCalled();
  });
});