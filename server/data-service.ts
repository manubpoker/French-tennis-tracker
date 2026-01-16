import { db } from "./db";
import { eq, desc, and, gte, lte, or, sql } from "drizzle-orm";
import { 
  players, 
  playerStatistics, 
  matches, 
  syncMetadata,
  imageAssets 
} from "@shared/schema";
import type { Player as ClientPlayer, Match as ClientMatch, PlayerStatistics as ClientStats } from "@shared/types/tennis";

type SyncType = "live_data" | "historical_stats" | "images";

export async function getSyncMetadata(syncType: SyncType) {
  const result = await db.select().from(syncMetadata).where(eq(syncMetadata.id, syncType)).limit(1);
  return result[0] || null;
}

export async function updateSyncMetadata(syncType: SyncType, data: Partial<{
  lastSyncAt: Date;
  lastSuccessfulSyncAt: Date;
  syncVersion: number;
  dataHash: string;
  status: string;
  errorMessage: string | null;
  playerCount: number;
  matchCount: number;
}>) {
  await db.insert(syncMetadata)
    .values({ id: syncType, ...data })
    .onConflictDoUpdate({
      target: syncMetadata.id,
      set: data,
    });
}

export async function upsertPlayer(player: ClientPlayer) {
  const now = new Date();
  
  await db.insert(players)
    .values({
      id: player.id,
      name: player.name,
      firstName: player.firstName,
      lastName: player.lastName,
      ranking: player.ranking,
      previousRanking: player.previousRanking || 0,
      points: player.points,
      country: player.country || "France",
      countryCode: player.countryCode || "FRA",
      birthDate: player.birthDate,
      age: player.age,
      height: player.height,
      weight: player.weight,
      turnedPro: player.turnedPro,
      plays: player.plays,
      imageUrl: player.imageUrl || null,
      twitterHandle: player.twitterHandle || null,
      instagramHandle: player.instagramHandle || null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: players.id,
      set: {
        name: player.name,
        firstName: player.firstName,
        lastName: player.lastName,
        ranking: player.ranking,
        previousRanking: player.previousRanking || 0,
        points: player.points,
        birthDate: player.birthDate,
        age: player.age,
        height: player.height,
        weight: player.weight,
        turnedPro: player.turnedPro,
        plays: player.plays,
        imageUrl: player.imageUrl || null,
        twitterHandle: player.twitterHandle || null,
        instagramHandle: player.instagramHandle || null,
        updatedAt: now,
      },
    });

  if (player.statistics) {
    await db.insert(playerStatistics)
      .values({
        playerId: player.id,
        ytdWins: player.statistics.ytdWins || 0,
        ytdLosses: player.statistics.ytdLosses || 0,
        ytdTitles: player.statistics.ytdTitles || 0,
        careerWins: player.statistics.careerWins || 0,
        careerLosses: player.statistics.careerLosses || 0,
        careerTitles: player.statistics.careerTitles || 0,
        careerHighRanking: player.statistics.careerHighRanking,
        careerHighRankingDate: player.statistics.careerHighRankingDate,
        currentStreakType: player.statistics.currentStreak?.type || "W",
        currentStreakCount: player.statistics.currentStreak?.count || 0,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: playerStatistics.id,
        set: {
          ytdWins: player.statistics.ytdWins || 0,
          ytdLosses: player.statistics.ytdLosses || 0,
          ytdTitles: player.statistics.ytdTitles || 0,
          careerWins: player.statistics.careerWins || 0,
          careerLosses: player.statistics.careerLosses || 0,
          careerTitles: player.statistics.careerTitles || 0,
          careerHighRanking: player.statistics.careerHighRanking,
          careerHighRankingDate: player.statistics.careerHighRankingDate,
          currentStreakType: player.statistics.currentStreak?.type || "W",
          currentStreakCount: player.statistics.currentStreak?.count || 0,
          updatedAt: now,
        },
      });
  }
}

export async function upsertMatch(match: ClientMatch) {
  const now = new Date();
  
  await db.insert(matches)
    .values({
      id: match.id,
      tournamentName: match.tournamentName,
      tournamentId: match.tournamentId,
      round: match.round,
      surface: match.surface,
      date: new Date(match.date),
      status: match.status,
      player1Id: match.player1.id,
      player1Name: match.player1.name,
      player1Ranking: match.player1.ranking,
      player1CountryCode: match.player1.countryCode,
      player1Seed: match.player1.seed,
      player1IsWinner: match.player1.isWinner,
      player1IsFrench: match.player1.isFrench,
      player2Id: match.player2.id,
      player2Name: match.player2.name,
      player2Ranking: match.player2.ranking,
      player2CountryCode: match.player2.countryCode,
      player2Seed: match.player2.seed,
      player2IsWinner: match.player2.isWinner,
      player2IsFrench: match.player2.isFrench,
      score: match.score || null,
      liveStats: match.liveStats || null,
      articles: match.articles || null,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: matches.id,
      set: {
        tournamentName: match.tournamentName,
        round: match.round,
        date: new Date(match.date),
        status: match.status,
        player1IsWinner: match.player1.isWinner,
        player2IsWinner: match.player2.isWinner,
        score: match.score || null,
        liveStats: match.liveStats || null,
        articles: match.articles || null,
        updatedAt: now,
      },
    });
}

export async function getAllPlayers(): Promise<ClientPlayer[]> {
  const dbPlayers = await db.select().from(players).orderBy(players.ranking);
  const allStats = await db.select().from(playerStatistics);
  const statsMap = new Map(allStats.map(s => [s.playerId, s]));
  
  const allMatches = await db.select()
    .from(matches)
    .where(eq(matches.status, "completed"))
    .orderBy(desc(matches.date))
    .limit(100);
  
  return dbPlayers.map(p => {
    const stats = statsMap.get(p.id);
    const playerMatches = allMatches
      .filter(m => m.player1Id === p.id || m.player2Id === p.id)
      .slice(0, 5);
    
    return {
      id: p.id,
      name: p.name,
      firstName: p.firstName,
      lastName: p.lastName,
      ranking: p.ranking,
      previousRanking: p.previousRanking || 0,
      points: p.points,
      country: p.country,
      countryCode: p.countryCode,
      birthDate: p.birthDate || "",
      age: p.age || 0,
      height: p.height || "",
      weight: p.weight || "",
      turnedPro: p.turnedPro || 0,
      plays: p.plays || "",
      imageUrl: p.localImagePath || p.imageUrl || undefined,
      twitterHandle: p.twitterHandle || undefined,
      instagramHandle: p.instagramHandle || undefined,
      statistics: stats ? {
        ytdWins: stats.ytdWins,
        ytdLosses: stats.ytdLosses,
        ytdTitles: stats.ytdTitles,
        careerWins: stats.careerWins,
        careerLosses: stats.careerLosses,
        careerTitles: stats.careerTitles,
        careerHighRanking: stats.careerHighRanking || p.ranking,
        careerHighRankingDate: stats.careerHighRankingDate || "",
        currentStreak: {
          type: (stats.currentStreakType as "W" | "L") || "W",
          count: stats.currentStreakCount || 0,
        },
      } : {
        ytdWins: 0,
        ytdLosses: 0,
        ytdTitles: 0,
        careerWins: 0,
        careerLosses: 0,
        careerTitles: 0,
        careerHighRanking: p.ranking,
        careerHighRankingDate: "",
        currentStreak: { type: "W" as const, count: 0 },
      },
      recentMatches: playerMatches.map(dbMatchToClientMatch),
    };
  });
}

export async function getPlayerById(id: string): Promise<ClientPlayer | null> {
  const allPlayers = await getAllPlayers();
  return allPlayers.find(p => p.id === id) || null;
}

export async function getLiveMatches(): Promise<ClientMatch[]> {
  const dbMatches = await db.select()
    .from(matches)
    .where(eq(matches.status, "live"))
    .orderBy(matches.date);
  
  return dbMatches.map(dbMatchToClientMatch);
}

export async function getUpcomingMatches(): Promise<ClientMatch[]> {
  const dbMatches = await db.select()
    .from(matches)
    .where(eq(matches.status, "scheduled"))
    .orderBy(matches.date)
    .limit(20);
  
  return dbMatches.map(dbMatchToClientMatch);
}

export async function getCompletedMatches(): Promise<ClientMatch[]> {
  const dbMatches = await db.select()
    .from(matches)
    .where(eq(matches.status, "completed"))
    .orderBy(desc(matches.date))
    .limit(50);
  
  return dbMatches.map(dbMatchToClientMatch);
}

export async function getMatchById(id: string): Promise<ClientMatch | null> {
  const result = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
  if (result.length === 0) return null;
  return dbMatchToClientMatch(result[0]);
}

function dbMatchToClientMatch(m: typeof matches.$inferSelect): ClientMatch {
  return {
    id: m.id,
    tournamentName: m.tournamentName,
    tournamentId: m.tournamentId,
    round: m.round,
    surface: m.surface as ClientMatch["surface"],
    date: m.date.toISOString(),
    status: m.status as ClientMatch["status"],
    player1: {
      id: m.player1Id,
      name: m.player1Name,
      ranking: m.player1Ranking,
      countryCode: m.player1CountryCode,
      seed: m.player1Seed || undefined,
      isWinner: m.player1IsWinner || undefined,
      isFrench: m.player1IsFrench,
    },
    player2: {
      id: m.player2Id,
      name: m.player2Name,
      ranking: m.player2Ranking,
      countryCode: m.player2CountryCode,
      seed: m.player2Seed || undefined,
      isWinner: m.player2IsWinner || undefined,
      isFrench: m.player2IsFrench,
    },
    score: m.score as ClientMatch["score"],
    liveStats: m.liveStats as ClientMatch["liveStats"],
    articles: m.articles as ClientMatch["articles"],
  };
}

export async function getDataVersion(): Promise<{ version: number; lastUpdated: Date | null }> {
  const meta = await getSyncMetadata("live_data");
  return {
    version: meta?.syncVersion || 0,
    lastUpdated: meta?.lastSuccessfulSyncAt || null,
  };
}

export async function hasPlayerData(): Promise<boolean> {
  const result = await db.select({ count: sql<number>`count(*)` }).from(players);
  return (result[0]?.count || 0) > 0;
}

export async function updatePlayerImage(playerId: string, localPath: string, thumbnailPath?: string) {
  await db.update(players)
    .set({
      localImagePath: localPath,
      thumbnailPath: thumbnailPath || null,
      imageIngestedAt: new Date(),
    })
    .where(eq(players.id, playerId));
}

export async function markHistoricalStatsIngested(playerId: string, version: number) {
  await db.update(players)
    .set({
      historicalStatsIngestedAt: new Date(),
      historicalStatsVersion: version,
    })
    .where(eq(players.id, playerId));
}

export async function getPlayersNeedingImageIngestion(): Promise<Array<{ id: string; imageUrl: string | null }>> {
  const result = await db.select({
    id: players.id,
    imageUrl: players.imageUrl,
  })
  .from(players)
  .where(sql`${players.imageIngestedAt} IS NULL AND ${players.imageUrl} IS NOT NULL`);
  
  return result;
}

export async function getPlayersNeedingHistoricalStats(): Promise<Array<{ id: string; name: string }>> {
  const result = await db.select({
    id: players.id,
    name: players.name,
  })
  .from(players)
  .where(sql`${players.historicalStatsIngestedAt} IS NULL`);
  
  return result;
}
