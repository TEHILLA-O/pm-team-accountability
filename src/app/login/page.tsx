import { LoginForm } from "@/components/login-form";
import { SignOut } from "@/components/sign-out";
import { currentAccess } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const access = await currentAccess();
  return (
    <div className="mx-auto max-w-md rounded-card bg-card p-6 shadow-card">
      <p className="text-xs uppercase tracking-[0.16em] text-tide-700">Access</p>
      <h1 className="mt-1 font-display text-4xl text-ink">Sign in</h1>
      {access.role ? (
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-6 text-muted">You are signed in as {access.role === "admin" ? "an admin" : "a lead"}.</p>
          <SignOut />
        </div>
      ) : access.authEnabled ? (
        <>
          <p className="mt-2 text-sm leading-6 text-muted">Use the admin password or the lead password. The session stays in a signed cookie on this browser.</p>
          <LoginForm />
        </>
      ) : (
        <p className="mt-3 text-sm leading-6 text-muted">This demo is read only. Set an admin password before changes are kept.</p>
      )}
    </div>
  );
}
