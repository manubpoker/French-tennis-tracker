import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import {
  getAllPlayers,
  getPlayerById,
  getLiveMatches,
  getUpcomingMatches,
  getMatchById,
  getDataVersion,
  hasPlayerData,
} from "./data-service";
import { runSync, getSyncStatus, isSyncInProgress, startBackgroundSync } from "./sync-service";
import { ingestHistoricalStats, isHistoricalIngestionInProgress } from "./historical-stats-service";
import { runImageIngestion } from "./image-service";

const clients = new Set<WebSocket>();

function broadcastDataUpdate(version: number) {
  const message = JSON.stringify({ type: "data_updated", version, timestamp: Date.now() });
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
  console.log(`[WS] Broadcasted data_updated to ${clients.size} clients`);
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/players", async (req, res) => {
    try {
      if (isSyncInProgress()) {
        const hasData = await hasPlayerData();
        if (!hasData) {
          res.status(202).json({ 
            status: "loading",
            message: "Data is being fetched. This may take a few minutes.",
          });
          return;
        }
      }
      
      const players = await getAllPlayers();
      if (players.length === 0 && !isSyncInProgress()) {
        runSync(true).then(() => {
          const status = getSyncStatus();
          broadcastDataUpdate(status.version);
        }).catch(console.error);
        
        res.status(202).json({ 
          status: "loading",
          message: "Initiating data fetch. This may take a few minutes.",
        });
        return;
      }
      
      res.json(players);
    } catch (error) {
      console.error("Error fetching players:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to fetch players" 
      });
    }
  });

  app.get("/api/players/:id", async (req, res) => {
    try {
      const player = await getPlayerById(req.params.id);
      if (!player) {
        return res.status(404).json({ error: "Player not found" });
      }
      res.json(player);
    } catch (error) {
      console.error("Error fetching player:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to fetch player" 
      });
    }
  });

  app.get("/api/matches/live", async (req, res) => {
    try {
      const matches = await getLiveMatches();
      res.json(matches);
    } catch (error) {
      console.error("Error fetching live matches:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to fetch live matches" 
      });
    }
  });

  app.get("/api/matches/upcoming", async (req, res) => {
    try {
      const matches = await getUpcomingMatches();
      res.json(matches);
    } catch (error) {
      console.error("Error fetching upcoming matches:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to fetch upcoming matches" 
      });
    }
  });

  app.get("/api/matches/:id", async (req, res) => {
    try {
      const match = await getMatchById(req.params.id);
      if (!match) {
        return res.status(404).json({ error: "Match not found" });
      }
      res.json(match);
    } catch (error) {
      console.error("Error fetching match:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to fetch match" 
      });
    }
  });

  app.post("/api/refresh", async (req, res) => {
    try {
      if (isSyncInProgress()) {
        return res.status(429).json({ 
          error: "A sync is already in progress. Please wait.",
          isSyncing: true 
        });
      }
      
      const result = await runSync(true);
      broadcastDataUpdate(getSyncStatus().version);
      res.json(result);
    } catch (error) {
      console.error("Error refreshing data:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to refresh data",
        success: false 
      });
    }
  });

  app.post("/api/refresh/deep", async (req, res) => {
    try {
      if (isSyncInProgress() || isHistoricalIngestionInProgress()) {
        return res.status(429).json({ 
          error: "A sync is already in progress. Please wait.",
          isSyncing: true 
        });
      }
      
      console.log("[API] Starting deep refresh...");
      const syncResult = await runSync(true);
      
      console.log("[API] Running historical stats ingestion...");
      const statsResult = await ingestHistoricalStats();
      
      console.log("[API] Running image ingestion...");
      const imageResult = await runImageIngestion();
      
      broadcastDataUpdate(getSyncStatus().version);
      
      res.json({
        success: true,
        sync: syncResult,
        historicalStats: statsResult,
        images: imageResult,
        message: `Deep refresh complete. Synced ${syncResult.playerCount} players, updated stats for ${statsResult.success} players.`
      });
    } catch (error) {
      console.error("Error in deep refresh:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to complete deep refresh",
        success: false 
      });
    }
  });

  app.post("/api/refresh/images", async (req, res) => {
    try {
      console.log("[API] Starting image ingestion...");
      const result = await runImageIngestion();
      
      broadcastDataUpdate(getSyncStatus().version);
      
      res.json({
        success: result.success,
        message: result.message,
      });
    } catch (error) {
      console.error("Error in image ingestion:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to ingest images",
        success: false 
      });
    }
  });

  app.get("/api/status", async (req, res) => {
    const syncStatus = getSyncStatus();
    const dataVersion = await getDataVersion();
    
    res.json({
      isSyncing: syncStatus.isSyncing,
      version: dataVersion.version,
      lastUpdated: dataVersion.lastUpdated?.toISOString() || null,
      lastError: syncStatus.lastError,
    });
  });

  app.get("/api/version", async (req, res) => {
    const dataVersion = await getDataVersion();
    res.json({
      version: dataVersion.version,
      lastUpdated: dataVersion.lastUpdated?.toISOString() || null,
    });
  });

  const httpServer = createServer(app);
  
  const wss = new WebSocketServer({ server: httpServer, path: "/ws" });
  
  wss.on("connection", (ws) => {
    clients.add(ws);
    console.log(`[WS] Client connected. Total: ${clients.size}`);
    
    getDataVersion().then(v => {
      ws.send(JSON.stringify({ type: "connected", version: v.version }));
    });
    
    ws.on("close", () => {
      clients.delete(ws);
      console.log(`[WS] Client disconnected. Total: ${clients.size}`);
    });
    
    ws.on("error", (error) => {
      console.error("[WS] Error:", error);
      clients.delete(ws);
    });
  });
  
  startBackgroundSync().catch(console.error);

  return httpServer;
}

export { broadcastDataUpdate };
