import "server-only";
import { store } from "./store";

/**
 * Operational log (NF-08). Never pass personal data here: form names,
 * reference numbers and error classes only. Raises an alert if the same
 * failure happens twice within an hour (section 6, rule 6): one alert per
 * event and context per clock hour, so nobody can flood the alerts inbox.
 */
export async function logEvent(event: string, detail: Record<string, string | number | boolean>, opts: { alertOnRepeat?: boolean } = {}) {
  const line: Record<string, string | number | boolean> = { event, ...detail, at: new Date().toISOString() };
  console.log(JSON.stringify(line));
  try {
    const s = store();
    await s.insert("event_log", line, { expiresAt: new Date(Date.now() + 90 * 86400_000) });
    if (opts.alertOnRepeat) {
      const hour = Math.floor(Date.now() / 3600_000);
      const seen = await s.nextSequence(`alert:${event}:${String(detail.context ?? "")}:${hour}`.slice(0, 200));
      if (seen === 2) {
        console.error(JSON.stringify({ event: "ALERT", reason: `${event} twice within an hour`, context: detail.context }));
        // Alert through the event engine (email, staff dashboard, and SMS/push once
        // connected), never for email failures themselves (no recursion).
        if (event !== "email_failed" && event !== "event_delivery_failed") {
          const [{ emit }, { inbox }] = await Promise.all([import("@/backend/events/engine"), import("./email")]);
          await emit("system.alert", { to: { email: inbox.alerts() }, data: { subject: `Website alert: ${event} (${detail.context})`, body: JSON.stringify(line, null, 2) } });
        }
      }
    }
  } catch {
    /* logging must never break a submission */
  }
}
