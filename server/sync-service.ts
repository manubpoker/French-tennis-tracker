import OpenAI from "openai";
import { 
  upsertPlayer, 
  upsertMatch, 
  updateSyncMetadata, 
  getSyncMetadata,
  hasPlayerData 
} from "./data-service";
import type { Player, Match } from "@shared/types/tennis";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

let isSyncing = false;
let syncVersion = 1;
let lastSyncError: string | null = null;
const SYNC_INTERVAL = 24 * 60 * 60 * 1000; // 24 hours

function getCurrentDate(): string {
  return new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
}

function getFrenchPlayersPrompt(): string {
  const currentDate = getCurrentDate();
  return `Today is ${currentDate}. Search for French tennis players in the current ATP rankings top 200. List their names, current rankings, points, and find their Wikipedia image URL.

IMPORTANT: Include their complete 2025 season statistics (wins, losses, titles won in 2025).

For social media, find each player's official X (Twitter) handle and Instagram handle if they have one.

For imageUrl, search Wikipedia for each player and get the main profile image URL (commons.wikimedia.org or upload.wikimedia.org format). If no Wikipedia image exists, use an empty string.

Return a JSON object:
{"players":[{"id":"firstname-lastname","name":"Full Name","firstName":"First","lastName":"Last","ranking":15,"previousRanking":16,"points":3200,"country":"France","countryCode":"FRA","birthDate":"1996-05-07","age":28,"height":"185cm","weight":"77kg","turnedPro":2015,"plays":"Right-handed","imageUrl":"https://upload.wikimedia.org/wikipedia/commons/...","twitterHandle":"playername","instagramHandle":"playername","statistics":{"ytdWins":25,"ytdLosses":12,"careerWins":250,"careerLosses":150,"ytdTitles":1,"careerTitles":5,"careerHighRanking":10,"careerHighRankingDate":"2023","currentStreak":{"type":"W","count":2}},"recentMatches":[]}]}`;
}

function getMatchesPrompt(): string {
  const currentDate = getCurrentDate();
  return `Today is ${currentDate}. Search for upcoming and recent tennis matches involving top French ATP players.

For each match, find 2-3 relevant NEWS ARTICLES ONLY from reputable sports publications (ESPN, ATP Tour official site, Tennis.com, L'Equipe, Eurosport, Tennis World USA, Tennis Magazine). DO NOT include social media posts, tweets, or Instagram posts - only professional sports journalism articles.

Return a JSON object:
{"live":[],"upcoming":[{"id":"m1","tournamentName":"Tournament","tournamentId":"t1","round":"R32","surface":"Hard","date":"2026-01-20T10:00:00Z","status":"scheduled","player1":{"id":"p1","name":"Player 1","ranking":10,"countryCode":"FRA","isFrench":true},"player2":{"id":"p2","name":"Player 2","ranking":20,"countryCode":"ESP","isFrench":false},"articles":[{"title":"Article headline","source":"ESPN","url":"https://...","publishedAt":"2026-01-15T10:00:00Z","snippet":"Brief summary..."}]}],"completed":[]}`;
}

function extractOutputText(response: any): string | null {
  if (!response?.output) return null;
  for (const item of response.output) {
    if (item.type === "message" && item.content) {
      for (const contentItem of item.content) {
        if (contentItem.type === "output_text" && contentItem.text) {
          return contentItem.text;
        }
      }
    }
  }
  return null;
}

function extractJSON(text: string): any {
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    try {
      return JSON.parse(jsonMatch[1].trim());
    } catch (e) {
      console.log("[Sync] Failed to parse code block JSON, trying other methods");
    }
  }
  
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart !== -1 && jsonEnd !== -1) {
    const jsonStr = text.slice(jsonStart, jsonEnd + 1);
    try {
      return JSON.parse(jsonStr);
    } catch (e) {
      console.log("[Sync] Failed to parse embedded JSON, length:", jsonStr.length);
      console.log("[Sync] First 200 chars:", jsonStr.substring(0, 200));
      throw new Error(`Could not parse JSON from AI response. Response preview: ${text.substring(0, 100)}`);
    }
  }
  
  throw new Error(`No JSON found in AI response. Response preview: ${text.substring(0, 100)}`);
}

async function fetchPlayersFromAI(): Promise<Player[]> {
  console.log("[Sync] Fetching players from AI...");
  const startTime = Date.now();
  
  const response = await (openai as any).responses.create({
    model: "gpt-5",
    tools: [{ type: "web_search" }],
    input: getFrenchPlayersPrompt(),
  });

  const duration = (Date.now() - startTime) / 1000;
  console.log(`[Sync] Players fetch completed in ${duration}s`);

  const outputText = extractOutputText(response);
  if (!outputText) throw new Error("Empty response from AI");
  
  const parsed = extractJSON(outputText);
  const players: Player[] = parsed.players || [];
  
  if (players.length === 0) {
    throw new Error("No French players found");
  }
  
  console.log(`[Sync] Found ${players.length} players`);
  return players;
}

async function fetchMatchesFromAI(): Promise<{ live: Match[]; upcoming: Match[]; completed: Match[] }> {
  console.log("[Sync] Fetching matches from AI...");
  const startTime = Date.now();
  
  const response = await (openai as any).responses.create({
    model: "gpt-5",
    tools: [{ type: "web_search" }],
    input: getMatchesPrompt(),
  });

  const duration = (Date.now() - startTime) / 1000;
  console.log(`[Sync] Matches fetch completed in ${duration}s`);

  const outputText = extractOutputText(response);
  if (!outputText) throw new Error("Empty response from AI");
  
  const parsed = extractJSON(outputText);
  return {
    live: parsed.live || [],
    upcoming: parsed.upcoming || [],
    completed: parsed.completed || [],
  };
}

export async function runSync(force = false): Promise<{ success: boolean; message: string; playerCount: number }> {
  if (isSyncing && !force) {
    throw new Error("Sync already in progress");
  }
  
  isSyncing = true;
  lastSyncError = null;
  
  try {
    await updateSyncMetadata("live_data", {
      status: "syncing",
      lastSyncAt: new Date(),
    });
    
    console.log("[Sync] Starting data sync...");
    
    const [players, matchData] = await Promise.all([
      fetchPlayersFromAI(),
      fetchMatchesFromAI(),
    ]);
    
    console.log("[Sync] Persisting players to database...");
    for (const player of players) {
      await upsertPlayer(player);
    }
    
    console.log("[Sync] Persisting matches to database...");
    const allMatches = [...matchData.live, ...matchData.upcoming, ...matchData.completed];
    for (const match of allMatches) {
      await upsertMatch(match);
    }
    
    syncVersion++;
    
    await updateSyncMetadata("live_data", {
      status: "idle",
      lastSuccessfulSyncAt: new Date(),
      syncVersion,
      playerCount: players.length,
      matchCount: allMatches.length,
      errorMessage: null,
    });
    
    console.log(`[Sync] Completed successfully. ${players.length} players, ${allMatches.length} matches`);
    
    return {
      success: true,
      message: `Synced ${players.length} players and ${allMatches.length} matches`,
      playerCount: players.length,
    };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    lastSyncError = errorMessage;
    
    await updateSyncMetadata("live_data", {
      status: "error",
      errorMessage,
    });
    
    console.error("[Sync] Failed:", errorMessage);
    throw error;
  } finally {
    isSyncing = false;
  }
}

export function getSyncStatus(): { 
  isSyncing: boolean; 
  version: number; 
  lastError: string | null 
} {
  return {
    isSyncing,
    version: syncVersion,
    lastError: lastSyncError,
  };
}

export function isSyncInProgress(): boolean {
  return isSyncing;
}

let syncInterval: NodeJS.Timeout | null = null;

export async function startBackgroundSync() {
  console.log("[Sync] Starting background sync service...");
  
  const hasData = await hasPlayerData();
  if (!hasData) {
    console.log("[Sync] No data in DB, running initial sync...");
    try {
      await runSync(true);
    } catch (error) {
      console.error("[Sync] Initial sync failed:", error);
    }
  } else {
    console.log("[Sync] Found existing data in DB");
  }
  
  syncInterval = setInterval(async () => {
    console.log("[Sync] Running scheduled sync...");
    try {
      await runSync();
    } catch (error) {
      console.error("[Sync] Scheduled sync failed:", error);
    }
  }, SYNC_INTERVAL);
  
  console.log(`[Sync] Background sync scheduled every ${SYNC_INTERVAL / 60000} minutes`);
}

export function stopBackgroundSync() {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
    console.log("[Sync] Background sync stopped");
  }
}
