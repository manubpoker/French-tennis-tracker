import OpenAI from "openai";
import { Player, Match } from "@shared/types/tennis";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

let cachedPlayers: Player[] | null = null;
let cachedMatches: { live: Match[]; upcoming: Match[]; completed: Match[] } | null = null;
let lastFetchTime: number = 0;
let isRefreshing: boolean = false;
const CACHE_DURATION = 10 * 60 * 1000;

const FRENCH_PLAYERS_PROMPT = `Search for French tennis players in the current ATP rankings top 200. List their names, current rankings, points, and find their Wikipedia image URL.

For imageUrl, search Wikipedia for each player and get the main profile image URL (commons.wikimedia.org or upload.wikimedia.org format). If no Wikipedia image exists, use an empty string.

Return a JSON object:
{"players":[{"id":"firstname-lastname","name":"Full Name","firstName":"First","lastName":"Last","ranking":15,"previousRanking":16,"points":3200,"country":"France","countryCode":"FRA","birthDate":"1996-05-07","age":28,"height":"185cm","weight":"77kg","turnedPro":2015,"plays":"Right-handed","imageUrl":"https://upload.wikimedia.org/wikipedia/commons/...","statistics":{"ytdWins":25,"ytdLosses":12,"careerWins":250,"careerLosses":150,"ytdTitles":1,"careerTitles":5,"careerHighRanking":10,"careerHighRankingDate":"2023","currentStreak":{"type":"W","count":2}},"recentMatches":[]}]}`;

const MATCHES_PROMPT = `Search for upcoming and recent tennis matches involving top French ATP players.

Return a JSON object:
{"live":[],"upcoming":[{"id":"m1","tournamentName":"Tournament","tournamentId":"t1","round":"R32","surface":"Hard","date":"2026-01-20T10:00:00Z","status":"scheduled","player1":{"id":"p1","name":"Player 1","ranking":15,"countryCode":"FRA","isFrench":true,"isWinner":null},"player2":{"id":"p2","name":"Player 2","ranking":25,"countryCode":"ESP","isFrench":false,"isWinner":null},"score":null}],"completed":[]}`;

function extractOutputText(response: any): string {
  if (response.output_text) {
    return response.output_text;
  }
  
  let outputText = "";
  if (response.output && Array.isArray(response.output)) {
    for (const item of response.output) {
      if (item.type === "message" && item.content) {
        for (const content of item.content) {
          if (content.type === "output_text" && content.text) {
            outputText += content.text;
          }
        }
      }
    }
  }
  
  return outputText;
}

function extractJSON(text: string): any {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("No valid JSON found in response");
  }
  
  try {
    return JSON.parse(jsonMatch[0]);
  } catch (e) {
    const cleaned = jsonMatch[0]
      .replace(/,\s*}/g, "}")
      .replace(/,\s*]/g, "]")
      .replace(/[\u0000-\u001F]+/g, " ");
    return JSON.parse(cleaned);
  }
}

async function fetchPlayersWithWebSearch(): Promise<Player[]> {
  console.log("Fetching French tennis players with web search...");
  const startTime = Date.now();
  
  const response = await (openai as any).responses.create({
    model: "gpt-5",
    tools: [{ type: "web_search" }],
    input: FRENCH_PLAYERS_PROMPT,
  });

  const duration = (Date.now() - startTime) / 1000;
  console.log(`Players fetch completed in ${duration}s`);

  const outputText = extractOutputText(response);
  
  if (!outputText) {
    throw new Error("Empty response from AI");
  }

  const parsed = extractJSON(outputText);
  const players: Player[] = parsed.players || [];

  if (players.length === 0) {
    throw new Error("No French players found in ATP top 200");
  }

  console.log(`Successfully fetched ${players.length} French players`);
  return players.sort((a, b) => a.ranking - b.ranking);
}

async function fetchMatchesWithWebSearch(): Promise<{ live: Match[]; upcoming: Match[]; completed: Match[] }> {
  console.log("Fetching matches with web search...");
  const startTime = Date.now();
  
  const response = await (openai as any).responses.create({
    model: "gpt-5",
    tools: [{ type: "web_search" }],
    input: MATCHES_PROMPT,
  });

  const duration = (Date.now() - startTime) / 1000;
  console.log(`Matches fetch completed in ${duration}s`);

  const outputText = extractOutputText(response);
  
  if (!outputText) {
    return { live: [], upcoming: [], completed: [] };
  }

  try {
    const parsed = extractJSON(outputText);
    console.log(`Fetched ${parsed.live?.length || 0} live, ${parsed.upcoming?.length || 0} upcoming, ${parsed.completed?.length || 0} completed matches`);
    
    return {
      live: parsed.live || [],
      upcoming: parsed.upcoming || [],
      completed: parsed.completed || [],
    };
  } catch (e) {
    console.log("Could not parse matches, returning empty arrays");
    return { live: [], upcoming: [], completed: [] };
  }
}

async function fetchAllTennisData(): Promise<{
  players: Player[];
  matches: { live: Match[]; upcoming: Match[]; completed: Match[] };
}> {
  const players = await fetchPlayersWithWebSearch();
  
  let matches: { live: Match[]; upcoming: Match[]; completed: Match[] };
  try {
    matches = await fetchMatchesWithWebSearch();
  } catch (e) {
    console.log("Matches fetch failed, using empty arrays");
    matches = { live: [], upcoming: [], completed: [] };
  }

  players.forEach((player) => {
    player.recentMatches = matches.completed
      .filter((m) => m.player1?.id === player.id || m.player2?.id === player.id)
      .slice(0, 5);
  });

  return { players, matches };
}

export async function getPlayers(): Promise<Player[]> {
  const now = Date.now();
  
  if (cachedPlayers && cachedPlayers.length > 0 && now - lastFetchTime < CACHE_DURATION) {
    return cachedPlayers;
  }

  if (isRefreshing) {
    if (cachedPlayers && cachedPlayers.length > 0) {
      return cachedPlayers;
    }
    throw new Error("Data is currently being fetched. Please wait 30-60 seconds.");
  }

  isRefreshing = true;
  try {
    const data = await fetchAllTennisData();
    cachedPlayers = data.players;
    cachedMatches = data.matches;
    lastFetchTime = now;
    return cachedPlayers;
  } finally {
    isRefreshing = false;
  }
}

export async function getPlayerById(id: string): Promise<Player | undefined> {
  const players = await getPlayers();
  return players.find((p) => p.id === id);
}

export async function getLiveMatches(): Promise<Match[]> {
  if (!cachedMatches) {
    await getPlayers();
  }
  return cachedMatches?.live || [];
}

export async function getUpcomingMatches(): Promise<Match[]> {
  if (!cachedMatches) {
    await getPlayers();
  }
  return cachedMatches?.upcoming || [];
}

export async function getMatchById(id: string): Promise<Match | undefined> {
  if (!cachedMatches) {
    await getPlayers();
  }

  const allMatches = [
    ...(cachedMatches?.live || []),
    ...(cachedMatches?.upcoming || []),
    ...(cachedMatches?.completed || []),
  ];

  return allMatches.find((m) => m.id === id);
}

export async function refreshData(): Promise<{ success: boolean; playerCount: number; message: string }> {
  console.log("Starting data refresh with web search...");
  
  if (isRefreshing) {
    throw new Error("A refresh is already in progress. Please wait.");
  }
  
  isRefreshing = true;
  try {
    const data = await fetchAllTennisData();
    cachedPlayers = data.players;
    cachedMatches = data.matches;
    lastFetchTime = Date.now();
    
    return {
      success: true,
      playerCount: cachedPlayers.length,
      message: `Successfully refreshed data for ${cachedPlayers.length} French players`,
    };
  } catch (error) {
    throw new Error(`Refresh failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  } finally {
    isRefreshing = false;
  }
}

export function getLastRefreshTime(): number {
  return lastFetchTime;
}

export function isDataRefreshing(): boolean {
  return isRefreshing;
}
