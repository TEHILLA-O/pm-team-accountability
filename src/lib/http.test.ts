import { describe, expect, it } from "vitest";
import { fail, guard, HttpError, parseJson, rateLimit, resetRateLimit } from "@/lib/http";
import { BlockerBody, SettingsBody } from "@/lib/schemas";

function request(body: string, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/blockers", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body,
  });
}

describe("validation", () => {
  it("accepts a blocker and rejects a short note", async () => {
    const good = await parseJson(
      request(JSON.stringify({ commitmentId: "c1", summary: "Waiting on a key", waitingOn: "Legal", severity: "low" })),
      BlockerBody,
    );
    expect(good.commitmentId).toBe("c1");
    await expect(parseJson(request(JSON.stringify({ commitmentId: "c1", summary: "no", waitingOn: "x", severity: "low" })), BlockerBody)).rejects.toBeInstanceOf(HttpError);
  });

  it("rejects empty settings", async () => {
    await expect(parseJson(request("{}"), SettingsBody)).rejects.toBeInstanceOf(HttpError);
  });

  it("rejects a body that is too large", async () => {
    await expect(parseJson(request(JSON.stringify({ summary: "x".repeat(40_000) })), BlockerBody)).rejects.toMatchObject({ status: 413 });
  });

  it("rejects file uploads", async () => {
    await expect(parseJson(request("hello", { "content-type": "multipart/form-data" }), BlockerBody)).rejects.toMatchObject({ status: 415 });
  });

  it("returns safe error JSON", async () => {
    const response = fail(new Error("secret stack\n    at hidden"));
    const payload = (await response.json()) as { error: string; stack?: string };
    expect(response.status).toBe(500);
    expect(payload.error).toBe("Something went wrong.");
    expect(JSON.stringify(payload)).not.toContain("hidden");
    expect(payload.stack).toBeUndefined();
  });
});

describe("request guard", () => {
  it("rejects an oversized write before the handler runs", async () => {
    const response = await guard(
      new Request("http://localhost/api/pipeline/run", { method: "POST", headers: { "content-length": "40000" } }),
      "lead",
    );
    expect(response).toBeInstanceOf(Response);
    if (response instanceof Response) expect(response.status).toBe(413);
  });
});

describe("rate limit", () => {
  it("blocks the sixth login in a minute", () => {
    resetRateLimit();
    for (let i = 0; i < 5; i += 1) expect(rateLimit("login:test", 5, 60_000, 1_000)).toBe(true);
    expect(rateLimit("login:test", 5, 60_000, 1_000)).toBe(false);
  });
});
