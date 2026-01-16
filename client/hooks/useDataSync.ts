import { useEffect, useRef, useCallback, useState } from "react";
import { AppState, AppStateStatus } from "react-native";
import { queryClient, getApiUrl } from "@/lib/query-client";

interface SyncState {
  isConnected: boolean;
  version: number;
  lastUpdated: Date | null;
}

export function useDataSync() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [syncState, setSyncState] = useState<SyncState>({
    isConnected: false,
    version: 0,
    lastUpdated: null,
  });

  const invalidateQueries = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["/api/players"] });
    queryClient.invalidateQueries({ queryKey: ["/api/matches"] });
    console.log("[DataSync] Invalidated queries after data update");
  }, []);

  const connect = useCallback(() => {
    try {
      const baseUrl = getApiUrl();
      const wsUrl = baseUrl.replace(/^https?:/, "wss:").replace(/\/$/, "") + "/ws";
      
      console.log("[DataSync] Connecting to:", wsUrl);
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("[DataSync] Connected");
        setSyncState(prev => ({ ...prev, isConnected: true }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          console.log("[DataSync] Message:", data);

          if (data.type === "connected") {
            setSyncState(prev => ({
              ...prev,
              version: data.version,
            }));
          } else if (data.type === "data_updated") {
            setSyncState(prev => ({
              ...prev,
              version: data.version,
              lastUpdated: new Date(data.timestamp),
            }));
            invalidateQueries();
          }
        } catch (e) {
          console.error("[DataSync] Failed to parse message:", e);
        }
      };

      ws.onerror = (error) => {
        console.error("[DataSync] Error:", error);
      };

      ws.onclose = () => {
        console.log("[DataSync] Disconnected");
        setSyncState(prev => ({ ...prev, isConnected: false }));
        wsRef.current = null;
        
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 5000);
      };
    } catch (error) {
      console.error("[DataSync] Connection error:", error);
      reconnectTimeoutRef.current = setTimeout(() => {
        connect();
      }, 5000);
    }
  }, [invalidateQueries]);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  useEffect(() => {
    connect();

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === "active") {
        if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
          connect();
        }
        invalidateQueries();
      } else if (nextAppState === "background") {
        disconnect();
      }
    };

    const subscription = AppState.addEventListener("change", handleAppStateChange);

    return () => {
      subscription.remove();
      disconnect();
    };
  }, [connect, disconnect, invalidateQueries]);

  const refreshData = useCallback(async () => {
    try {
      const baseUrl = getApiUrl();
      const response = await fetch(new URL("/api/refresh", baseUrl), {
        method: "POST",
      });
      
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Refresh failed");
      }
      
      return await response.json();
    } catch (error) {
      console.error("[DataSync] Refresh error:", error);
      throw error;
    }
  }, []);

  return {
    ...syncState,
    refreshData,
  };
}
