type SessionStatus = "idle" | "busy" | "retry" | "error" | "unknown";

interface SessionState {
  status: SessionStatus;
  agent: string | undefined;
  busySince: number | undefined;
  lastTransition: number;
}

interface TransitionResult {
  changed: boolean;
  prev: SessionStatus;
  current: SessionStatus;
}

export class SessionStateTracker {
  private readonly states = new Map<string, SessionState>();
  private readonly agentHistory = new Map<string, string[]>();

  transition(sessionID: string, newStatus: SessionStatus): TransitionResult {
    const now = Date.now();
    const existing = this.states.get(sessionID);

    if (!existing) {
      this.states.set(sessionID, {
        status: newStatus,
        agent: undefined,
        busySince: newStatus === "busy" ? now : undefined,
        lastTransition: now,
      });

      return {
        changed: true,
        prev: "unknown",
        current: newStatus,
      };
    }

    if (existing.status === newStatus) {
      return {
        changed: false,
        prev: existing.status,
        current: existing.status,
      };
    }

    const prev = existing.status;
    existing.status = newStatus;
    existing.lastTransition = now;
    if (newStatus === "busy") {
      existing.busySince = now;
    }
    if (newStatus === "idle") {
      existing.busySince = undefined;
    }

    return {
      changed: true,
      prev,
      current: newStatus,
    };
  }

  setAgent(sessionID: string, agentName: string): void {
    const existing = this.states.get(sessionID);
    if (existing) {
      existing.agent = agentName;
    } else {
      this.states.set(sessionID, {
        status: "unknown",
        agent: agentName,
        busySince: undefined,
        lastTransition: Date.now(),
      });
    }

    const history = this.agentHistory.get(sessionID) ?? [];
    if (history[history.length - 1] !== agentName) {
      history.push(agentName);
    }
    this.agentHistory.set(sessionID, history);
  }

  getAgent(sessionID: string): string | undefined {
    return this.states.get(sessionID)?.agent;
  }

  getState(sessionID: string): SessionState | undefined {
    return this.states.get(sessionID);
  }

  getAgentHistory(sessionID: string): string[] {
    return [...(this.agentHistory.get(sessionID) ?? [])];
  }

  setBusySince(sessionID: string, time: number): void {
    const existing = this.states.get(sessionID);
    if (existing) {
      existing.busySince = time;
      return;
    }

    this.states.set(sessionID, {
      status: "busy",
      agent: undefined,
      busySince: time,
      lastTransition: Date.now(),
    });
  }

  clearSession(sessionID: string): void {
    this.states.delete(sessionID);
    this.agentHistory.delete(sessionID);
  }
}

export type { SessionStatus };
