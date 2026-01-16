import OpenAI from "openai";
import { Player, Match, PlayerStatistics } from "@shared/types/tennis";

const openai = new OpenAI({
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});

let cachedPlayers: Player[] | null = null;
let cachedMatches: { live: Match[]; upcoming: Match[]; completed: Match[] } | null = null;
let lastFetchTime: number = 0;
const CACHE_DURATION = 5 * 60 * 1000;

const FRENCH_PLAYERS_PROMPT = `You are a tennis data expert. Provide current data about active French tennis players ranked in the ATP top 200.

Return a JSON array of players with this exact structure for each player:
{
  "id": "unique-id",
  "name": "Full Name",
  "firstName": "First",
  "lastName": "Last",
  "ranking": number,
  "previousRanking": number,
  "points": number,
  "country": "France",
  "countryCode": "FRA",
  "birthDate": "YYYY-MM-DD",
  "age": number,
  "height": "X'XX\" (Xcm)",
  "weight": "XXX lbs (XXkg)",
  "turnedPro": year,
  "plays": "Right-handed (two-handed backhand)",
  "statistics": {
    "ytdWins": number,
    "ytdLosses": number,
    "careerWins": number,
    "careerLosses": number,
    "ytdTitles": number,
    "careerTitles": number,
    "careerHighRanking": number,
    "careerHighRankingDate": "Month YYYY",
    "currentStreak": { "type": "W" or "L", "count": number }
  },
  "recentMatches": [array of 5 recent matches]
}

Include all French players currently in ATP top 200. Return ONLY valid JSON, no markdown.`;

const MATCHES_PROMPT = `You are a tennis data expert. Provide current match information for French tennis players.

Return a JSON object with this structure:
{
  "live": [array of currently live matches],
  "upcoming": [array of scheduled matches in the next 30 days],
  "completed": [array of recently completed matches]
}

Each match should have:
{
  "id": "unique-match-id",
  "tournamentName": "Tournament Name",
  "tournamentId": "tournament-id",
  "round": "Round of 32", "Quarterfinal", etc.,
  "surface": "Hard", "Clay", "Grass", or "Carpet",
  "date": "ISO date string",
  "status": "scheduled", "live", or "completed",
  "player1": {
    "id": "player-id",
    "name": "Player Name",
    "ranking": number,
    "countryCode": "FRA" or other,
    "seed": number or null,
    "isWinner": boolean (only for completed),
    "isFrench": boolean
  },
  "player2": { same structure },
  "score": {
    "sets": [{ "player1Games": number, "player2Games": number }],
    "currentSet": number,
    "currentGame": { "server": "player1" or "player2", "player1Points": "0-40/AD", "player2Points": "0-40/AD" }
  },
  "liveStats": { only for live matches with serve stats }
}

Focus on matches involving French players. Return ONLY valid JSON, no markdown.`;

function generateMockPlayers(): Player[] {
  const players: Player[] = [
    {
      id: "gael-monfils",
      name: "Gael Monfils",
      firstName: "Gael",
      lastName: "Monfils",
      ranking: 41,
      previousRanking: 45,
      points: 1245,
      country: "France",
      countryCode: "FRA",
      birthDate: "1986-09-01",
      age: 38,
      height: "6'4\" (193cm)",
      weight: "183 lbs (83kg)",
      turnedPro: 2004,
      plays: "Right-handed (two-handed backhand)",
      statistics: {
        ytdWins: 18,
        ytdLosses: 12,
        careerWins: 504,
        careerLosses: 262,
        ytdTitles: 1,
        careerTitles: 12,
        careerHighRanking: 6,
        careerHighRankingDate: "November 2016",
        currentStreak: { type: "W", count: 3 },
      },
      recentMatches: [],
    },
    {
      id: "ugo-humbert",
      name: "Ugo Humbert",
      firstName: "Ugo",
      lastName: "Humbert",
      ranking: 14,
      previousRanking: 16,
      points: 2890,
      country: "France",
      countryCode: "FRA",
      birthDate: "1998-06-26",
      age: 26,
      height: "6'2\" (188cm)",
      weight: "170 lbs (77kg)",
      turnedPro: 2018,
      plays: "Left-handed (two-handed backhand)",
      statistics: {
        ytdWins: 32,
        ytdLosses: 16,
        careerWins: 124,
        careerLosses: 78,
        ytdTitles: 2,
        careerTitles: 5,
        careerHighRanking: 13,
        careerHighRankingDate: "October 2024",
        currentStreak: { type: "W", count: 5 },
      },
      recentMatches: [],
    },
    {
      id: "arthur-fils",
      name: "Arthur Fils",
      firstName: "Arthur",
      lastName: "Fils",
      ranking: 20,
      previousRanking: 24,
      points: 2145,
      country: "France",
      countryCode: "FRA",
      birthDate: "2004-03-08",
      age: 20,
      height: "6'1\" (185cm)",
      weight: "165 lbs (75kg)",
      turnedPro: 2022,
      plays: "Right-handed (two-handed backhand)",
      statistics: {
        ytdWins: 28,
        ytdLosses: 14,
        careerWins: 62,
        careerLosses: 35,
        ytdTitles: 1,
        careerTitles: 2,
        careerHighRanking: 20,
        careerHighRankingDate: "January 2025",
        currentStreak: { type: "W", count: 2 },
      },
      recentMatches: [],
    },
    {
      id: "adrian-mannarino",
      name: "Adrian Mannarino",
      firstName: "Adrian",
      lastName: "Mannarino",
      ranking: 52,
      previousRanking: 48,
      points: 1050,
      country: "France",
      countryCode: "FRA",
      birthDate: "1988-06-29",
      age: 36,
      height: "6'0\" (183cm)",
      weight: "170 lbs (77kg)",
      turnedPro: 2007,
      plays: "Left-handed (two-handed backhand)",
      statistics: {
        ytdWins: 15,
        ytdLosses: 18,
        careerWins: 342,
        careerLosses: 285,
        ytdTitles: 0,
        careerTitles: 3,
        careerHighRanking: 21,
        careerHighRankingDate: "January 2023",
        currentStreak: { type: "L", count: 2 },
      },
      recentMatches: [],
    },
    {
      id: "giovanni-mpetshi-perricard",
      name: "Giovanni Mpetshi Perricard",
      firstName: "Giovanni",
      lastName: "Mpetshi Perricard",
      ranking: 28,
      previousRanking: 32,
      points: 1820,
      country: "France",
      countryCode: "FRA",
      birthDate: "2003-10-18",
      age: 21,
      height: "6'8\" (203cm)",
      weight: "189 lbs (86kg)",
      turnedPro: 2022,
      plays: "Right-handed (two-handed backhand)",
      statistics: {
        ytdWins: 25,
        ytdLosses: 12,
        careerWins: 48,
        careerLosses: 28,
        ytdTitles: 1,
        careerTitles: 1,
        careerHighRanking: 28,
        careerHighRankingDate: "January 2025",
        currentStreak: { type: "W", count: 4 },
      },
      recentMatches: [],
    },
    {
      id: "corentin-moutet",
      name: "Corentin Moutet",
      firstName: "Corentin",
      lastName: "Moutet",
      ranking: 65,
      previousRanking: 58,
      points: 892,
      country: "France",
      countryCode: "FRA",
      birthDate: "1999-04-25",
      age: 25,
      height: "5'11\" (180cm)",
      weight: "159 lbs (72kg)",
      turnedPro: 2018,
      plays: "Left-handed (one-handed backhand)",
      statistics: {
        ytdWins: 12,
        ytdLosses: 15,
        careerWins: 95,
        careerLosses: 88,
        ytdTitles: 0,
        careerTitles: 1,
        careerHighRanking: 52,
        careerHighRankingDate: "August 2024",
        currentStreak: { type: "L", count: 1 },
      },
      recentMatches: [],
    },
    {
      id: "benjamin-bonzi",
      name: "Benjamin Bonzi",
      firstName: "Benjamin",
      lastName: "Bonzi",
      ranking: 78,
      previousRanking: 72,
      points: 745,
      country: "France",
      countryCode: "FRA",
      birthDate: "1996-06-09",
      age: 28,
      height: "6'1\" (185cm)",
      weight: "176 lbs (80kg)",
      turnedPro: 2017,
      plays: "Right-handed (two-handed backhand)",
      statistics: {
        ytdWins: 10,
        ytdLosses: 12,
        careerWins: 112,
        careerLosses: 92,
        ytdTitles: 0,
        careerTitles: 2,
        careerHighRanking: 42,
        careerHighRankingDate: "March 2023",
        currentStreak: { type: "W", count: 1 },
      },
      recentMatches: [],
    },
    {
      id: "arthur-rinderknech",
      name: "Arthur Rinderknech",
      firstName: "Arthur",
      lastName: "Rinderknech",
      ranking: 85,
      previousRanking: 80,
      points: 685,
      country: "France",
      countryCode: "FRA",
      birthDate: "1995-10-28",
      age: 29,
      height: "6'5\" (196cm)",
      weight: "198 lbs (90kg)",
      turnedPro: 2017,
      plays: "Right-handed (two-handed backhand)",
      statistics: {
        ytdWins: 8,
        ytdLosses: 14,
        careerWins: 98,
        careerLosses: 84,
        ytdTitles: 0,
        careerTitles: 1,
        careerHighRanking: 43,
        careerHighRankingDate: "May 2023",
        currentStreak: { type: "L", count: 3 },
      },
      recentMatches: [],
    },
  ];

  const matches = generateMockMatches(players);
  players.forEach((player) => {
    player.recentMatches = matches.completed
      .filter(
        (m) =>
          m.player1.id === player.id || m.player2.id === player.id
      )
      .slice(0, 5);
  });

  return players.sort((a, b) => a.ranking - b.ranking);
}

function generateMockMatches(players: Player[]): { live: Match[]; upcoming: Match[]; completed: Match[] } {
  const tournaments = [
    { name: "Australian Open", surface: "Hard" as const, category: "Grand Slam" },
    { name: "Roland Garros", surface: "Clay" as const, category: "Grand Slam" },
    { name: "Wimbledon", surface: "Grass" as const, category: "Grand Slam" },
    { name: "ATP Masters 1000 Indian Wells", surface: "Hard" as const, category: "ATP 1000" },
    { name: "ATP Masters 1000 Monte-Carlo", surface: "Clay" as const, category: "ATP 1000" },
    { name: "ATP 500 Dubai", surface: "Hard" as const, category: "ATP 500" },
    { name: "ATP 250 Montpellier", surface: "Hard" as const, category: "ATP 250" },
  ];

  const opponents = [
    { id: "jannik-sinner", name: "Jannik Sinner", ranking: 1, countryCode: "ITA" },
    { id: "carlos-alcaraz", name: "Carlos Alcaraz", ranking: 2, countryCode: "ESP" },
    { id: "alexander-zverev", name: "Alexander Zverev", ranking: 3, countryCode: "GER" },
    { id: "daniil-medvedev", name: "Daniil Medvedev", ranking: 5, countryCode: "RUS" },
    { id: "taylor-fritz", name: "Taylor Fritz", ranking: 6, countryCode: "USA" },
    { id: "casper-ruud", name: "Casper Ruud", ranking: 7, countryCode: "NOR" },
    { id: "andrey-rublev", name: "Andrey Rublev", ranking: 8, countryCode: "RUS" },
    { id: "tommy-paul", name: "Tommy Paul", ranking: 12, countryCode: "USA" },
  ];

  const rounds = ["R128", "R64", "R32", "R16", "Quarterfinal", "Semifinal", "Final"];

  const live: Match[] = [];
  const upcoming: Match[] = [];
  const completed: Match[] = [];

  players.slice(0, 3).forEach((player, idx) => {
    const tournament = tournaments[idx % tournaments.length];
    const opponent = opponents[idx % opponents.length];

    live.push({
      id: `live-${player.id}`,
      tournamentName: tournament.name,
      tournamentId: tournament.name.toLowerCase().replace(/\s+/g, "-"),
      round: rounds[3 + idx],
      surface: tournament.surface,
      date: new Date().toISOString(),
      status: "live",
      player1: {
        id: player.id,
        name: player.name,
        ranking: player.ranking,
        countryCode: player.countryCode,
        isFrench: true,
      },
      player2: {
        id: opponent.id,
        name: opponent.name,
        ranking: opponent.ranking,
        countryCode: opponent.countryCode,
        isFrench: false,
      },
      score: {
        sets: [
          { player1Games: 6, player2Games: 4 },
          { player1Games: 3, player2Games: 6 },
          { player1Games: 4, player2Games: 3 },
        ],
        currentSet: 3,
        currentGame: {
          server: "player1",
          player1Points: "30",
          player2Points: "15",
        },
      },
      liveStats: {
        aces: { player1: 8, player2: 5 },
        doubleFaults: { player1: 2, player2: 3 },
        firstServePercentage: { player1: 68, player2: 62 },
        firstServePointsWon: { player1: 72, player2: 65 },
        secondServePointsWon: { player1: 48, player2: 52 },
        breakPointsSaved: { player1: "3/5", player2: "2/4" },
        breakPointsConverted: { player1: "2/4", player2: "3/5" },
        winners: { player1: 24, player2: 18 },
        unforcedErrors: { player1: 16, player2: 22 },
        totalPointsWon: { player1: 82, player2: 75 },
      },
    });
  });

  players.forEach((player, idx) => {
    for (let i = 0; i < 3; i++) {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + 1 + idx * 2 + i * 3);
      const tournament = tournaments[(idx + i) % tournaments.length];
      const opponent = opponents[(idx + i + 1) % opponents.length];

      upcoming.push({
        id: `upcoming-${player.id}-${i}`,
        tournamentName: tournament.name,
        tournamentId: tournament.name.toLowerCase().replace(/\s+/g, "-"),
        round: rounds[i],
        surface: tournament.surface,
        date: futureDate.toISOString(),
        status: "scheduled",
        player1: {
          id: player.id,
          name: player.name,
          ranking: player.ranking,
          countryCode: player.countryCode,
          isFrench: true,
        },
        player2: {
          id: opponent.id,
          name: opponent.name,
          ranking: opponent.ranking,
          countryCode: opponent.countryCode,
          isFrench: false,
        },
      });
    }
  });

  players.forEach((player, idx) => {
    for (let i = 0; i < 5; i++) {
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 1 - i * 2);
      const tournament = tournaments[(idx + i) % tournaments.length];
      const opponent = opponents[(idx + i) % opponents.length];
      const playerWon = Math.random() > 0.4;

      completed.push({
        id: `completed-${player.id}-${i}`,
        tournamentName: tournament.name,
        tournamentId: tournament.name.toLowerCase().replace(/\s+/g, "-"),
        round: rounds[i % rounds.length],
        surface: tournament.surface,
        date: pastDate.toISOString(),
        status: "completed",
        player1: {
          id: player.id,
          name: player.name,
          ranking: player.ranking,
          countryCode: player.countryCode,
          isFrench: true,
          isWinner: playerWon,
        },
        player2: {
          id: opponent.id,
          name: opponent.name,
          ranking: opponent.ranking,
          countryCode: opponent.countryCode,
          isFrench: false,
          isWinner: !playerWon,
        },
        score: {
          sets: playerWon
            ? [
                { player1Games: 6, player2Games: 4 },
                { player1Games: 7, player2Games: 5 },
              ]
            : [
                { player1Games: 4, player2Games: 6 },
                { player1Games: 3, player2Games: 6 },
              ],
        },
      });
    }
  });

  return { live, upcoming, completed };
}

async function fetchTennisDataFromAI(): Promise<{
  players: Player[];
  matches: { live: Match[]; upcoming: Match[]; completed: Match[] };
}> {
  try {
    const playersResponse = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a tennis data expert. Return only valid JSON data.",
        },
        { role: "user", content: FRENCH_PLAYERS_PROMPT },
      ],
      response_format: { type: "json_object" },
      max_completion_tokens: 8192,
    });

    const playersContent = playersResponse.choices[0]?.message?.content;
    let players: Player[] = [];

    if (playersContent) {
      try {
        const parsed = JSON.parse(playersContent);
        players = Array.isArray(parsed) ? parsed : parsed.players || [];
      } catch {
        console.log("Failed to parse AI response, using mock data");
        players = generateMockPlayers();
      }
    }

    if (players.length === 0) {
      players = generateMockPlayers();
    }

    const matches = generateMockMatches(players);

    players.forEach((player) => {
      player.recentMatches = matches.completed
        .filter((m) => m.player1.id === player.id || m.player2.id === player.id)
        .slice(0, 5);
    });

    return { players, matches };
  } catch (error) {
    console.error("Error fetching tennis data from AI:", error);
    const players = generateMockPlayers();
    const matches = generateMockMatches(players);
    return { players, matches };
  }
}

export async function getPlayers(): Promise<Player[]> {
  const now = Date.now();
  if (cachedPlayers && now - lastFetchTime < CACHE_DURATION) {
    return cachedPlayers;
  }

  const data = await fetchTennisDataFromAI();
  cachedPlayers = data.players;
  cachedMatches = data.matches;
  lastFetchTime = now;

  return cachedPlayers;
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

export async function refreshData(): Promise<void> {
  cachedPlayers = null;
  cachedMatches = null;
  lastFetchTime = 0;
  await getPlayers();
}
