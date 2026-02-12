import type { Event } from "@opencode-ai/sdk";
import type { MonitorConfig } from "../config";
import type { DedupEngine } from "../dedup";
import type { TimerManager } from "../timers";

export function handlePermissionEvent(
  event: Event,
  _config: MonitorConfig,
  dedup: DedupEngine,
  timers: TimerManager,
  webhookFn: (text: string) => void,
): void {
  if (event.type === "permission.updated") {
    const permission = event.properties;
    const dedupKey = `perm:${permission.id}`;
    if (dedup.shouldSend(dedupKey)) {
      webhookFn(
        `[OpenCode] Permission wait: ${permission.title} (${permission.sessionID})`,
      );
    }
    timers.startPermissionReminder(
      permission.id,
      permission.title,
      permission.sessionID,
    );
    return;
  }

  if (event.type === "permission.replied") {
    timers.clearPermissionReminder(event.properties.permissionID);
  }
}
