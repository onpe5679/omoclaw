import type { Plugin } from "@opencode-ai/plugin";
import fs from "node:fs";
import { loadConfig } from "./config";
import { DedupEngine } from "./dedup";
import { handleAgentEvent } from "./handlers/agent";
import { handlePermissionEvent } from "./handlers/permission";
import { handleSessionStatusEvent } from "./handlers/session-status";
import { SessionStateTracker } from "./state";
import { TimerManager } from "./timers";
import { sendWebhook } from "./webhook";

const DEBUG_LOG_PATH = "/tmp/opencode-monitor-debug.log";

const SessionMonitorPlugin: Plugin = async (_ctx) => {
  const config = loadConfig();

  const debugLog = config.debug
    ? (msg: string): void => {
        const line = `[${new Date().toISOString()}] ${msg}\n`;
        try {
          fs.appendFileSync(DEBUG_LOG_PATH, line);
        } catch {
          // ignore
        }
      }
    : undefined;

  debugLog?.("Plugin initializing...");
  debugLog?.(
    `Config loaded: enabled=${config.enabled}, url=${config.webhook.url}`,
  );

  if (!config.enabled) {
    debugLog?.("Plugin disabled, exiting.");
    return {};
  }

  if (!config.webhook.url || !config.webhook.token) {
    console.log(
      "[monitor] Webhook not configured. Set webhook.url and webhook.token in ~/.config/opencode/opencode-monitor.json",
    );
    return {};
  }

  const dedup = new DedupEngine(config.dedupTtlMs);
  const state = new SessionStateTracker();
  const webhookFn = (text: string) => {
    debugLog?.(`WEBHOOK: ${text}`);
    sendWebhook(config, text);
  };
  const timers = new TimerManager(config, webhookFn);

  debugLog?.("Plugin loaded successfully. Waiting for events...");
  console.log("[monitor] Session monitor plugin loaded");

  return {
    event: async ({ event }) => {
      debugLog?.(
        `EVENT: ${event.type} props=${JSON.stringify(event.properties).slice(0, 200)}`,
      );
      handleAgentEvent(event, state);
      handlePermissionEvent(event, config, dedup, timers, webhookFn);
      handleSessionStatusEvent(event, dedup, state, timers, webhookFn, debugLog);
    },
  };
};

export default SessionMonitorPlugin;
