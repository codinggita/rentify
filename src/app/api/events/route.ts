import { NextRequest } from "next/server";
import { subscribeLiveEvents } from "@/lib/server/events";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const cleanup = (
        unsubscribe: () => void,
        heartbeat: ReturnType<typeof setInterval>,
        maxLifetime: ReturnType<typeof setTimeout>
      ) => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        clearTimeout(maxLifetime);
        unsubscribe();
        try {
          controller.close();
        } catch {}
      };

      controller.enqueue(
        encoder.encode(
          `retry: 5000\nevent: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`
        )
      );

      const unsubscribe = subscribeLiveEvents((evt) => {
        if (closed) return;
        try {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(evt)}\n\n`)
          );
        } catch {
          cleanup(unsubscribe, heartbeat, maxLifetime);
        }
      });

      const heartbeat = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": keep-alive\n\n"));
        } catch {
          cleanup(unsubscribe, heartbeat, maxLifetime);
        }
      }, 10000);

      // Close gracefully at 20s before serverless function execution limits
      // EventSource automatically reconnects after `retry: 5000`.
      const maxLifetime = setTimeout(() => {
        cleanup(unsubscribe, heartbeat, maxLifetime);
      }, 20000);

      req.signal.addEventListener("abort", () => {
        cleanup(unsubscribe, heartbeat, maxLifetime);
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
