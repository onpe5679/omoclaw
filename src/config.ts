import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export interface MonitorConfig {
  webhook: {
    url: string;
    token: string;
  };
  staleTimeoutMs: number;
  permissionReminderMs: number;
  dedupTtlMs: number;
  idleConfirmDelayMs: number;
  debug: boolean;
  enabled: boolean;
}

const DEFAULT_CONFIG: MonitorConfig = {
  webhook: {
    url: "",
    token: "",
  },
  staleTimeoutMs: 900_000,
  permissionReminderMs: 120_000,
  dedupTtlMs: 30_000,
  idleConfirmDelayMs: 1_500,
  debug: false,
  enabled: true,
};

function stripJsonComments(input: string): string {
  const noBlock = input.replace(/\/\*[\s\S]*?\*\//g, "");
  return noBlock.replace(/^\s*\/\/.*$/gm, "");
}

function asObject(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return undefined;
  }

  return value as Record<string, unknown>;
}

export function loadConfig(): MonitorConfig {
  const filePath = path.join(
    os.homedir(),
    ".config",
    "opencode",
    "opencode-monitor.json",
  );

  try {
    const raw = fs.readFileSync(filePath, "utf8");
    const parsed: unknown = JSON.parse(stripJsonComments(raw));
    const root = asObject(parsed);
    if (!root) {
      return DEFAULT_CONFIG;
    }

    const webhook = asObject(root.webhook);

    return {
      webhook: {
        url:
          typeof webhook?.url === "string"
            ? webhook.url
            : DEFAULT_CONFIG.webhook.url,
        token:
          typeof webhook?.token === "string"
            ? webhook.token
            : DEFAULT_CONFIG.webhook.token,
      },
      staleTimeoutMs:
        typeof root.staleTimeoutMs === "number"
          ? root.staleTimeoutMs
          : DEFAULT_CONFIG.staleTimeoutMs,
      permissionReminderMs:
        typeof root.permissionReminderMs === "number"
          ? root.permissionReminderMs
          : DEFAULT_CONFIG.permissionReminderMs,
      dedupTtlMs:
        typeof root.dedupTtlMs === "number"
          ? root.dedupTtlMs
          : DEFAULT_CONFIG.dedupTtlMs,
      idleConfirmDelayMs:
        typeof root.idleConfirmDelayMs === "number"
          ? root.idleConfirmDelayMs
          : DEFAULT_CONFIG.idleConfirmDelayMs,
      debug:
        typeof root.debug === "boolean" ? root.debug : DEFAULT_CONFIG.debug,
      enabled:
        typeof root.enabled === "boolean" ? root.enabled : DEFAULT_CONFIG.enabled,
    };
  } catch {
    return DEFAULT_CONFIG;
  }
}
