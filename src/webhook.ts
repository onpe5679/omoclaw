import type { MonitorConfig } from "./config";

export function sendWebhook(config: MonitorConfig, text: string): void {
  void fetch(config.webhook.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.webhook.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text, mode: "now" }),
  })
    .then(() => {
      console.log("[monitor] webhook sent:", text);
    })
    .catch((error: unknown) => {
      console.error("[monitor] webhook error:", error);
    });
}
