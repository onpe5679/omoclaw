import type { Event } from "@opencode-ai/sdk";
import type { DedupEngine } from "../dedup";
import type { SessionStateTracker, SessionStatus } from "../state";
import type { TimerManager } from "../timers";

function shortSessionID(sessionID: string): string {
  return sessionID.slice(0, 12);
}

function buildAgentChain(
  state: SessionStateTracker,
  sessionID: string,
): string {
  const history = state.getAgentHistory(sessionID);
  if (history.length === 0) {
    return "unknown-agent";
  }
  return history.join(" -> ");
}

function toSessionStatus(statusType: string): SessionStatus {
  if (
    statusType === "idle" ||
    statusType === "busy" ||
    statusType === "retry" ||
    statusType === "error" ||
    statusType === "unknown"
  ) {
    return statusType;
  }
  return "unknown";
}

export function handleSessionStatusEvent(
  event: Event,
  dedup: DedupEngine,
  state: SessionStateTracker,
  timers: TimerManager,
  webhookFn: (text: string) => void,
  debugLog?: (msg: string) => void,
): void {
  const log = debugLog ?? (() => {});

  if (event.type === "session.status") {
    const sessionID = event.properties.sessionID;
    const status = event.properties.status;
    const statusType = toSessionStatus(status.type);

    const transition = state.transition(sessionID, statusType);

    if (transition.changed && transition.current === "busy") {
      state.setBusySince(sessionID, Date.now());
      timers.startStaleTimer(sessionID);
      return;
    }

    if (
      transition.changed &&
      transition.current === "idle" &&
      transition.prev === "busy"
    ) {
      log(`busy→idle transition detected for ${shortSessionID(sessionID)}`);
      const dedupKey = `idle:${sessionID}`;
      if (dedup.shouldSend(dedupKey)) {
        const agentChain = buildAgentChain(state, sessionID);
        log(`Sending webhook: agentChain=${agentChain}`);
        webhookFn(
          `[OpenCode] Session completed (${shortSessionID(sessionID)}) — ${agentChain}`,
        );
      }
      timers.clearStaleTimer(sessionID);
      state.clearSession(sessionID);
      return;
    }

    if (transition.current === "retry" && status.type === "retry") {
      const dedupKey = `retry:${sessionID}:${status.attempt}`;
      if (dedup.shouldSend(dedupKey)) {
        webhookFn(
          `[OpenCode] Retry #${status.attempt}: ${status.message} (${shortSessionID(sessionID)})`,
        );
      }
    }

    return;
  }

  if (event.type === "session.error") {
    const sessionID = event.properties.sessionID;
    if (!sessionID) {
      return;
    }

    state.transition(sessionID, "error");
    timers.clearStaleTimer(sessionID);

    const errorName = event.properties.error?.name ?? "UnknownError";
    const dedupKey = `error:${sessionID}:${errorName}`;
    if (dedup.shouldSend(dedupKey)) {
      webhookFn(
        `[OpenCode] Error: ${errorName} (${shortSessionID(sessionID)})`,
      );
    }
  }
}
