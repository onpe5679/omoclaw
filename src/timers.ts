import type { MonitorConfig } from "./config";

export class TimerManager {
  private readonly config: MonitorConfig;
  private readonly webhookFn: (text: string) => void;
  private readonly staleTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly permissionTimers = new Map<
    string,
    { sessionID: string; timer: ReturnType<typeof setTimeout> }
  >();

  constructor(config: MonitorConfig, webhookFn: (text: string) => void) {
    this.config = config;
    this.webhookFn = webhookFn;
  }

  startStaleTimer(sessionID: string): void {
    this.clearStaleTimer(sessionID);

    const timer = setTimeout(() => {
      this.webhookFn(
        `[OpenCode] Session stale: ${sessionID.slice(0, 12)} (${sessionID})`,
      );
      this.staleTimers.delete(sessionID);
    }, this.config.staleTimeoutMs);

    this.staleTimers.set(sessionID, timer);
  }

  clearStaleTimer(sessionID: string): void {
    const timer = this.staleTimers.get(sessionID);
    if (!timer) {
      return;
    }

    clearTimeout(timer);
    this.staleTimers.delete(sessionID);
  }

  startPermissionReminder(
    permissionID: string,
    title: string,
    sessionID: string,
  ): void {
    this.clearPermissionReminder(permissionID);

    const timer = setTimeout(() => {
      this.webhookFn(
        `[OpenCode] Permission still waiting: ${title} (${sessionID})`,
      );
      this.permissionTimers.delete(permissionID);
    }, this.config.permissionReminderMs);

    this.permissionTimers.set(permissionID, { sessionID, timer });
  }

  clearPermissionReminder(permissionID: string): void {
    const existing = this.permissionTimers.get(permissionID);
    if (!existing) {
      return;
    }

    clearTimeout(existing.timer);
    this.permissionTimers.delete(permissionID);
  }

  clearSession(sessionID: string): void {
    this.clearStaleTimer(sessionID);

    for (const [permissionID, entry] of this.permissionTimers.entries()) {
      if (entry.sessionID === sessionID) {
        clearTimeout(entry.timer);
        this.permissionTimers.delete(permissionID);
      }
    }
  }
}
