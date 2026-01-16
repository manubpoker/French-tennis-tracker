export interface Player {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  ranking: number;
  previousRanking: number;
  points: number;
  country: string;
  countryCode: string;
  birthDate: string;
  age: number;
  height: string;
  weight: string;
  turnedPro: number;
  plays: string;
  imageUrl?: string;
  twitterHandle?: string;
  instagramHandle?: string;
  statistics: PlayerStatistics;
  recentMatches: Match[];
}

export interface PlayerStatistics {
  ytdWins: number;
  ytdLosses: number;
  careerWins: number;
  careerLosses: number;
  ytdTitles: number;
  careerTitles: number;
  careerHighRanking: number;
  careerHighRankingDate: string;
  currentStreak: {
    type: "W" | "L";
    count: number;
  };
}

export interface Article {
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  snippet: string;
}

export interface Match {
  id: string;
  tournamentName: string;
  tournamentId: string;
  round: string;
  surface: "Hard" | "Clay" | "Grass" | "Carpet";
  date: string;
  status: "scheduled" | "live" | "completed";
  player1: MatchPlayer;
  player2: MatchPlayer;
  score?: MatchScore;
  liveStats?: LiveStats;
  articles?: Article[];
}

export interface MatchPlayer {
  id: string;
  name: string;
  ranking: number;
  countryCode: string;
  seed?: number;
  isWinner?: boolean;
  isFrench: boolean;
}

export interface MatchScore {
  sets: SetScore[];
  currentSet?: number;
  currentGame?: {
    server: "player1" | "player2";
    player1Points: string;
    player2Points: string;
  };
}

export interface SetScore {
  player1Games: number;
  player2Games: number;
  tiebreak?: {
    player1Points: number;
    player2Points: number;
  };
}

export interface LiveStats {
  aces: { player1: number; player2: number };
  doubleFaults: { player1: number; player2: number };
  firstServePercentage: { player1: number; player2: number };
  firstServePointsWon: { player1: number; player2: number };
  secondServePointsWon: { player1: number; player2: number };
  breakPointsSaved: { player1: string; player2: string };
  breakPointsConverted: { player1: string; player2: string };
  winners: { player1: number; player2: number };
  unforcedErrors: { player1: number; player2: number };
  totalPointsWon: { player1: number; player2: number };
}

export interface Tournament {
  id: string;
  name: string;
  location: string;
  country: string;
  surface: "Hard" | "Clay" | "Grass" | "Carpet";
  category: "Grand Slam" | "ATP 1000" | "ATP 500" | "ATP 250";
  startDate: string;
  endDate: string;
  prizeMoney: string;
}

export interface HeadToHead {
  player1Id: string;
  player2Id: string;
  player1Wins: number;
  player2Wins: number;
  matches: Match[];
}

export type RankingTier = "top10" | "top50" | "top200";

export function getRankingTier(ranking: number): RankingTier {
  if (ranking <= 10) return "top10";
  if (ranking <= 50) return "top50";
  return "top200";
}

export function formatScore(score: MatchScore): string {
  return score.sets
    .map((set) => {
      let setScore = `${set.player1Games}-${set.player2Games}`;
      if (set.tiebreak) {
        const loserTiebreakPoints = Math.min(
          set.tiebreak.player1Points,
          set.tiebreak.player2Points
        );
        setScore += `(${loserTiebreakPoints})`;
      }
      return setScore;
    })
    .join(" ");
}

export function getFormIndicator(recentMatches: Match[], playerId: string): string {
  return recentMatches
    .slice(0, 5)
    .map((match) => {
      const isPlayer1 = match.player1.id === playerId;
      const player = isPlayer1 ? match.player1 : match.player2;
      return player.isWinner ? "W" : "L";
    })
    .join("");
}
