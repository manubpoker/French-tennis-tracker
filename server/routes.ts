import type { Express } from "express";
import { createServer, type Server } from "node:http";
import {
  getPlayers,
  getPlayerById,
  getLiveMatches,
  getUpcomingMatches,
  getMatchById,
  refreshData,
} from "./tennis-data";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/players", async (req, res) => {
    try {
      const players = await getPlayers();
      res.json(players);
    } catch (error) {
      console.error("Error fetching players:", error);
      res.status(500).json({ error: "Failed to fetch players" });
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
      res.status(500).json({ error: "Failed to fetch player" });
    }
  });

  app.get("/api/matches/live", async (req, res) => {
    try {
      const matches = await getLiveMatches();
      res.json(matches);
    } catch (error) {
      console.error("Error fetching live matches:", error);
      res.status(500).json({ error: "Failed to fetch live matches" });
    }
  });

  app.get("/api/matches/upcoming", async (req, res) => {
    try {
      const matches = await getUpcomingMatches();
      res.json(matches);
    } catch (error) {
      console.error("Error fetching upcoming matches:", error);
      res.status(500).json({ error: "Failed to fetch upcoming matches" });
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
      res.status(500).json({ error: "Failed to fetch match" });
    }
  });

  app.post("/api/refresh", async (req, res) => {
    try {
      await refreshData();
      res.json({ success: true, message: "Data refreshed successfully" });
    } catch (error) {
      console.error("Error refreshing data:", error);
      res.status(500).json({ error: "Failed to refresh data" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
