import { EventEmitter } from "node:events";

export interface RentifyLiveEvent {
  id: string;
  event: string;
  title: string;
  message: string;
  targetRole?: string;
  targetUserId?: string;
  timestamp: string;
}

const globalForBus = globalThis as unknown as {
  __rentifyBus?: EventEmitter;
};

const bus = globalForBus.__rentifyBus ?? new EventEmitter();
bus.setMaxListeners(50);
globalForBus.__rentifyBus = bus;

export function emitLiveEvent(
  payload: Omit<RentifyLiveEvent, "id" | "timestamp">
) {
  const eventObj: RentifyLiveEvent = {
    ...payload,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
  };
  bus.emit("rentify_event", eventObj);
}

export function subscribeLiveEvents(
  listener: (event: RentifyLiveEvent) => void
): () => void {
  bus.on("rentify_event", listener);
  return () => {
    bus.off("rentify_event", listener);
  };
}
