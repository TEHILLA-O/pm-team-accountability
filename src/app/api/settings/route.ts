import { updateSettings } from "@/lib/actions";
import { mutate, parseJson, readJson } from "@/lib/http";
import { SettingsBody } from "@/lib/schemas";
import { settingsView } from "@/lib/view";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: Request) {
  return readJson(request, () => settingsView());
}

export function PUT(request: Request) {
  return mutate(request, "admin", "settings_update", async () => {
    const body = await parseJson(request, SettingsBody);
    const settings = await updateSettings(body);
    return { status: 200, body: { settings } };
  });
}
