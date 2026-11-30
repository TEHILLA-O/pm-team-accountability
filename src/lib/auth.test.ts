import { describe, expect, it } from "vitest";
import { issueSession, passwordRole, signSession, verifySessionToken } from "@/lib/auth";

const env = { ADMIN_PASSWORD: "studio-admin", LEAD_PASSWORD: "studio-lead", AUTH_SECRET: "signing-secret" };

describe("session cookies", () => {
  it("signs and verifies a session", () => {
    const token = issueSession("admin", "signing-secret", 1_700_000_000_000);
    expect(verifySessionToken(token, env, 1_700_000_000_000)?.role).toBe("admin");
  });

  it("rejects a tampered token", () => {
    const token = issueSession("admin", "signing-secret", 1_700_000_000_000);
    const [body] = token.split(".");
    expect(verifySessionToken(`${body}.not-the-signature`, env)).toBeNull();
  });

  it("rejects an expired token", () => {
    const token = signSession({ role: "lead", exp: 10 }, "signing-secret");
    expect(verifySessionToken(token, env, 20_000)).toBeNull();
  });

  it("maps passwords to roles", () => {
    expect(passwordRole("studio-admin", env)).toBe("admin");
    expect(passwordRole("studio-lead", env)).toBe("lead");
    expect(passwordRole("nope", env)).toBeNull();
  });

  it("does not accept a session when no secret is configured", () => {
    const token = issueSession("admin", "signing-secret");
    expect(verifySessionToken(token, {})).toBeNull();
  });
});
