import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const players = pgTable("players", {
  id: varchar("id", { length: 128 }).primaryKey(),
  name: text("name").notNull(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  ranking: integer("ranking").notNull(),
  previousRanking: integer("previous_ranking").notNull().default(0),
  points: integer("points").notNull(),
  country: text("country").notNull().default("France"),
  countryCode: text("country_code").notNull().default("FRA"),
  birthDate: text("birth_date"),
  age: integer("age"),
  height: text("height"),
  weight: text("weight"),
  turnedPro: integer("turned_pro"),
  plays: text("plays"),
  imageUrl: text("image_url"),
  twitterHandle: text("twitter_handle"),
  instagramHandle: text("instagram_handle"),
  localImagePath: text("local_image_path"),
  thumbnailPath: text("thumbnail_path"),
  imageIngestedAt: timestamp("image_ingested_at"),
  historicalStatsIngestedAt: timestamp("historical_stats_ingested_at"),
  historicalStatsVersion: integer("historical_stats_version").default(1),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  rankingIdx: index("players_ranking_idx").on(table.ranking),
}));

export const playerStatistics = pgTable("player_statistics", {
  id: varchar("id", { length: 128 })
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  playerId: varchar("player_id", { length: 128 })
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  ytdWins: integer("ytd_wins").notNull().default(0),
  ytdLosses: integer("ytd_losses").notNull().default(0),
  ytdTitles: integer("ytd_titles").notNull().default(0),
  careerWins: integer("career_wins").notNull().default(0),
  careerLosses: integer("career_losses").notNull().default(0),
  careerTitles: integer("career_titles").notNull().default(0),
  careerHighRanking: integer("career_high_ranking"),
  careerHighRankingDate: text("career_high_ranking_date"),
  currentStreakType: text("current_streak_type").default("W"),
  currentStreakCount: integer("current_streak_count").default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  playerIdx: index("player_statistics_player_idx").on(table.playerId),
}));

export const matches = pgTable("matches", {
  id: varchar("id", { length: 128 }).primaryKey(),
  tournamentName: text("tournament_name").notNull(),
  tournamentId: text("tournament_id").notNull(),
  round: text("round").notNull(),
  surface: text("surface").notNull(),
  date: timestamp("date").notNull(),
  status: text("status").notNull(),
  player1Id: text("player1_id").notNull(),
  player1Name: text("player1_name").notNull(),
  player1Ranking: integer("player1_ranking").notNull(),
  player1CountryCode: text("player1_country_code").notNull(),
  player1Seed: integer("player1_seed"),
  player1IsWinner: boolean("player1_is_winner"),
  player1IsFrench: boolean("player1_is_french").notNull().default(false),
  player2Id: text("player2_id").notNull(),
  player2Name: text("player2_name").notNull(),
  player2Ranking: integer("player2_ranking").notNull(),
  player2CountryCode: text("player2_country_code").notNull(),
  player2Seed: integer("player2_seed"),
  player2IsWinner: boolean("player2_is_winner"),
  player2IsFrench: boolean("player2_is_french").notNull().default(false),
  score: jsonb("score"),
  liveStats: jsonb("live_stats"),
  articles: jsonb("articles"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  statusIdx: index("matches_status_idx").on(table.status),
  dateIdx: index("matches_date_idx").on(table.date),
}));

export const syncMetadata = pgTable("sync_metadata", {
  id: varchar("id", { length: 64 }).primaryKey(),
  lastSyncAt: timestamp("last_sync_at"),
  lastSuccessfulSyncAt: timestamp("last_successful_sync_at"),
  syncVersion: integer("sync_version").notNull().default(1),
  dataHash: text("data_hash"),
  status: text("status").notNull().default("idle"),
  errorMessage: text("error_message"),
  playerCount: integer("player_count").default(0),
  matchCount: integer("match_count").default(0),
});

export const imageAssets = pgTable("image_assets", {
  id: varchar("id", { length: 128 })
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  playerId: varchar("player_id", { length: 128 })
    .notNull()
    .references(() => players.id, { onDelete: "cascade" }),
  sourceUrl: text("source_url").notNull(),
  localPath: text("local_path").notNull(),
  thumbnailPath: text("thumbnail_path"),
  mimeType: text("mime_type").notNull(),
  sizeBytes: integer("size_bytes"),
  width: integer("width"),
  height: integer("height"),
  ingestedAt: timestamp("ingested_at").defaultNow().notNull(),
}, (table) => ({
  playerIdx: index("image_assets_player_idx").on(table.playerId),
}));

export type Player = typeof players.$inferSelect;
export type InsertPlayer = typeof players.$inferInsert;
export type PlayerStatistics = typeof playerStatistics.$inferSelect;
export type InsertPlayerStatistics = typeof playerStatistics.$inferInsert;
export type Match = typeof matches.$inferSelect;
export type InsertMatch = typeof matches.$inferInsert;
export type SyncMetadata = typeof syncMetadata.$inferSelect;
export type ImageAsset = typeof imageAssets.$inferSelect;
