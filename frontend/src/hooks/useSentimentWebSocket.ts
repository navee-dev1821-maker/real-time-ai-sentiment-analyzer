"use client";

import { useEffect, useRef, useState } from "react";
import { WS_BASE_URL } from "@/lib/api";
import type { SentimentResult } from "@/types/sentiment";

export type WSStatus = "connecting" | "connected" | "disconnected";

export function useSentimentWebSocket(
  onNewSentiment?: (item: SentimentResult) => void,
  onBatchSentiment?: () => void
) {
  const [status, setStatus] = useState<WSStatus>("connecting");
  const wsRef = useRef<WebSocket | null>(null);
  const onNewRef = useRef(onNewSentiment);
  const onBatchRef = useRef(onBatchSentiment);

  onNewRef.current = onNewSentiment;
  onBatchRef.current = onBatchSentiment;

  useEffect(() => {
    let active = true;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;

    const handleLocalEvent = (e: Event) => {
      const custom = e as CustomEvent<SentimentResult>;
      if (custom.detail) {
        onNewRef.current?.(custom.detail);
      }
    };
    window.addEventListener("cs_b_g11_local_sentiment", handleLocalEvent);

    const connect = () => {
      if (!active) return;
      setStatus("connecting");
      try {
        const ws = new WebSocket(WS_BASE_URL);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!active) return;
          setStatus("connected");
          pingTimer = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send("ping");
            }
          }, 25000);
        };

        ws.onmessage = (event) => {
          try {
            const payload = JSON.parse(event.data);
            if (payload.event === "new_sentiment" && payload.data) {
              onNewRef.current?.(payload.data as SentimentResult);
            } else if (payload.event === "batch_sentiment") {
              onBatchRef.current?.();
            }
          } catch {
            // ignore non-json frames
          }
        };

        ws.onclose = () => {
          if (!active) return;
          setStatus("disconnected");
          if (pingTimer) clearInterval(pingTimer);
          reconnectTimer = setTimeout(connect, 15000);
        };

        ws.onerror = () => {
          ws.close();
        };
      } catch {
        setStatus("disconnected");
        reconnectTimer = setTimeout(connect, 15000);
      }
    };

    connect();

    return () => {
      active = false;
      window.removeEventListener("cs_b_g11_local_sentiment", handleLocalEvent);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      wsRef.current?.close();
    };
  }, []);

  return { status };
}
