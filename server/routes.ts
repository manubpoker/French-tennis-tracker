import type { Express } from "express";
import { createServer, type Server } from "node:http";
import {
  getPlayers,
  getPlayerById,
  getLiveMatches,
  getUpcomingMatches,
  getMatchById,
  refreshData,
  getLastRefreshTime,
  isDataRefreshing,
} from "./tennis-data";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/players", async (req, res) => {
    try {
      const players = await getPlayers();
      res.json(players);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to fetch players";
      if (errorMessage.includes("currently being fetched")) {
        res.status(202).json({ 
          status: "loading",
          message: "Data is being fetched via AI web search. This may take 2-3 minutes.",
        });
      } else {
        console.error("Error fetching players:", error);
        res.status(500).json({ error: errorMessage });
      }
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
      if (isDataRefreshing()) {
        return res.status(429).json({ 
          error: "A refresh is already in progress. Please wait.",
          isRefreshing: true 
        });
      }
      
      const result = await refreshData();
      res.json(result);
    } catch (error) {
      console.error("Error refreshing data:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to refresh data",
        success: false 
      });
    }
  });

  app.get("/api/status", async (req, res) => {
    const lastRefresh = getLastRefreshTime();
    res.json({
      isRefreshing: isDataRefreshing(),
      lastRefresh: lastRefresh ? new Date(lastRefresh).toISOString() : null,
      cacheAge: lastRefresh ? Date.now() - lastRefresh : null,
    });
  });

  const httpServer = createServer(app);

  return httpServer;
}
