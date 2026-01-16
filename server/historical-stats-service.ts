import OpenAI from "openai";
import { db } from "./db";
import { playerStatistics, players } from "@shared/schema";
import { eq } from "drizzle-orm";
import { 
  getPlayersNeedingHistoricalStats, 
  markHistoricalStatsIngested,
  updateSyncMetadata 
} from "./data-service";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

const CURRENT_STATS_VERSION = 1;

let isIngesting = false;

function getCurrentDate(): string {
  return new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });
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
    return JSON.parse(jsonMatch[1].trim());
  }
  const jsonStart = text.indexOf("{");
  const jsonEnd = text.lastIndexOf("}");
  if (jsonStart !== -1 && jsonEnd !== -1) {
    return JSON.parse(text.slice(jsonStart, jsonEnd + 1));
  }
  return JSON.parse(text);
}

async function fetchDeepHistoricalStats(playerName: string): Promise<{
  ytdWins: number;
  ytdLosses: number;
  ytdTitles: number;
  careerWins: number;
  careerLosses: number;
  careerTitles: number;
  grandSlamTitles: number;
  careerHighRanking: number;
  careerHighRankingDate: string;
  prizeMoneyUSD: number;
  bestGrandSlamResult: string;
  surfaceStats: {
    hard: { wins: number; losses: number };
    clay: { wins: number; losses: number };
    grass: { wins: number; losses: number };
  };
} | null> {
  const currentDate = getCurrentDate();
  const prompt = `Today is ${currentDate}. Search for complete career statistics for ${playerName}, the French tennis player.

Find:
- 2025 season wins and losses (YTD stats for 2025)
- 2025 season titles count
- Total career wins and losses
- Career titles count
- Grand Slam titles (if any)
- Career high ranking and when achieved
- Approximate career prize money in USD
- Best Grand Slam result (e.g., "Semifinal French Open 2023")
- Win/loss record by surface (hard, clay, grass)

Return JSON:
{
  "ytdWins": 15,
  "ytdLosses": 8,
  "ytdTitles": 1,
  "careerWins": 250,
  "careerLosses": 150,
  "careerTitles": 5,
  "grandSlamTitles": 0,
  "careerHighRanking": 10,
  "careerHighRankingDate": "March 2023",
  "prizeMoneyUSD": 5000000,
  "bestGrandSlamResult": "Quarterfinal Australian Open 2024",
  "surfaceStats": {
    "hard": { "wins": 100, "losses": 60 },
    "clay": { "wins": 120, "losses": 50 },
    "grass": { "wins": 30, "losses": 40 }
  }
}`;

  try {
    const response = await (openai as any).responses.create({
      model: "gpt-5",
      tools: [{ type: "web_search" }],
      input: prompt,
    });

    const outputText = extractOutputText(response);
    if (!outputText) return null;
    
    return extractJSON(outputText);
  } catch (error) {
    console.error(`[HistoricalStats] Failed to fetch for ${playerName}:`, error);
    return null;
  }
}

export async function ingestHistoricalStats(): Promise<{ processed: number; success: number }> {
  if (isIngesting) {
    throw new Error("Historical stats ingestion already in progress");
  }
  
  isIngesting = true;
  
  try {
    const playersNeedingStats = await getPlayersNeedingHistoricalStats();
    console.log(`[HistoricalStats] Found ${playersNeedingStats.length} players needing historical stats`);
    
    if (playersNeedingStats.length === 0) {
      return { processed: 0, success: 0 };
    }
    
    await updateSyncMetadata("historical_stats", {
      status: "syncing",
      lastSyncAt: new Date(),
    });
    
    let successCount = 0;
    
    for (const player of playersNeedingStats) {
      console.log(`[HistoricalStats] Fetching deep stats for ${player.name}...`);
      
      const stats = await fetchDeepHistoricalStats(player.name);
      
      if (stats) {
        await db.update(playerStatistics)
          .set({
            ytdWins: stats.ytdWins || 0,
            ytdLosses: stats.ytdLosses || 0,
            ytdTitles: stats.ytdTitles || 0,
            careerWins: stats.careerWins,
            careerLosses: stats.careerLosses,
            careerTitles: stats.careerTitles,
            careerHighRanking: stats.careerHighRanking,
            careerHighRankingDate: stats.careerHighRankingDate,
            updatedAt: new Date(),
          })
          .where(eq(playerStatistics.playerId, player.id));
        
        await markHistoricalStatsIngested(player.id, CURRENT_STATS_VERSION);
        successCount++;
        console.log(`[HistoricalStats] Successfully ingested for ${player.name}`);
      }
      
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    await updateSyncMetadata("historical_stats", {
      status: "idle",
      lastSuccessfulSyncAt: new Date(),
      playerCount: successCount,
    });
    
    console.log(`[HistoricalStats] Completed: ${successCount}/${playersNeedingStats.length} successful`);
    
    return { processed: playersNeedingStats.length, success: successCount };
  } finally {
    isIngesting = false;
  }
}

export function isHistoricalIngestionInProgress(): boolean {
  return isIngesting;
}

export async function triggerHistoricalStatsUpdate(playerId: string): Promise<boolean> {
  const player = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
  if (player.length === 0) return false;
  
  console.log(`[HistoricalStats] Triggered update for ${player[0].name}`);
  
  const stats = await fetchDeepHistoricalStats(player[0].name);
  
  if (stats) {
    await db.update(playerStatistics)
      .set({
        ytdWins: stats.ytdWins || 0,
        ytdLosses: stats.ytdLosses || 0,
        ytdTitles: stats.ytdTitles || 0,
        careerWins: stats.careerWins,
        careerLosses: stats.careerLosses,
        careerTitles: stats.careerTitles,
        careerHighRanking: stats.careerHighRanking,
        careerHighRankingDate: stats.careerHighRankingDate,
        updatedAt: new Date(),
      })
      .where(eq(playerStatistics.playerId, playerId));
    
    await markHistoricalStatsIngested(playerId, CURRENT_STATS_VERSION);
    return true;
  }
  
  return false;
}
