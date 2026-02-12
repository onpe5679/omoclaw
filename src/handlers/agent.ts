import type { Event } from "@opencode-ai/sdk";
import type { SessionStateTracker } from "../state";

export function handleAgentEvent(event: Event, state: SessionStateTracker): void {
  // Track agent from message.updated events (info.agent field)
  if (event.type === "message.updated") {
    const info = event.properties?.info as Record<string, unknown>;
    const agent = info?.agent;
    const sessionID = info?.sessionID;
    if (typeof agent === "string" && typeof sessionID === "string") {
      state.setAgent(sessionID, agent);
    }
    return;
  }

  // Also track from message.part.updated if part has agent info
  if (event.type === "message.part.updated") {
    const { part } = event.properties;
    if (part.type === "agent" && part.name) {
      state.setAgent(part.sessionID, part.name);
    }
  }
}
