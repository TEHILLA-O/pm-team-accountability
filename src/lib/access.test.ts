import { describe, expect, it } from "vitest";
import { decideMcp, decideWrite, describeAccess } from "@/lib/access";

describe("access", () => {
  it("keeps the public demo read only", () => {
    const access = describeAccess({}, null);
    expect(access.mode).toBe("demo");
    expect(access.canOperate).toBe(false);
    expect(access.banner).toContain("read only");
    const write = decideWrite({}, null, null, null, "lead");
    expect(write.ok).toBe(false);
    if (!write.ok) expect(write.status).toBe(403);
  });

  it("asks for a sign in when a password is set", () => {
    const write = decideWrite({ ADMIN_PASSWORD: "secret" }, null, null, null, "lead");
    expect(write.ok).toBe(false);
    if (!write.ok) expect(write.status).toBe(401);
  });

  it("lets an admin do more than a lead", () => {
    const env = { ADMIN_PASSWORD: "secret" };
    const lead = decideWrite(env, { role: "lead", exp: 9_999_999_999 }, null, null, "admin");
    const admin = decideWrite(env, { role: "admin", exp: 9_999_999_999 }, null, null, "admin");
    expect(lead.ok).toBe(false);
    expect(admin.ok).toBe(true);
  });

  it("accepts a matching API key as an admin writer", () => {
    const write = decideWrite({ API_KEY: "machine" }, null, null, "Bearer machine", "admin");
    expect(write.ok).toBe(true);
  });

  it("requires the API key on MCP when it is set", () => {
    expect(decideMcp({ API_KEY: "machine" }, null, null).ok).toBe(false);
    expect(decideMcp({ API_KEY: "machine" }, "machine", null).ok).toBe(true);
    expect(decideMcp({}, null, null).ok).toBe(true);
  });
});
