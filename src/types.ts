export interface Card {
  suit: 'S' | 'H' | 'D' | 'C';
  rank: '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';
}

export type GamePhase = 'LOBBY' | 'BIDDING' | 'DECLARATION' | 'PLAYING' | 'ROUND_END' | 'GAME_OVER';

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  position: number; // 0 (Self), 1 (Right), 2 (Top), 3 (Left)
  isReady: boolean;
  isOnline: boolean;
  cardCount: number;
}

export interface PlayedCard {
  playerId: string;
  card: Card;
  position: number;
}

export interface GameState {
  roomId: string;
  phase: GamePhase;
  players: Player[];
  dealerIdx: number;
  currentTurnIdx: number;
  
  // Bidding details
  bids: (number | 'PASS' | null)[]; // length 4, holds bids for current bidding round
  highestBidderIdx: number | null;
  highestBid: number | null; // 7, 8, or 9
  
  // Declaration details
  trumpSuit: 'S' | 'H' | 'D' | 'C' | null;
  
  // Play details
  playedCards: PlayedCard[]; // current trick being played (length 0-4)
  tricksWon: number[]; // length 4, counts tricks won by each position
  team1Tricks: number; // sum of tricks won by positions 0 and 2
  team2Tricks: number; // sum of tricks won by positions 1 and 3
  
  // Scores
  team1Score: number;
  team2Score: number;
  pointsLimit: number; // 30, 40, or 50
  
  // Results
  winnerTeam: 1 | 2 | null;
  lastRoundSummary: {
    team1Tricks: number;
    team2Tricks: number;
    team1ScoreChange: number;
    team2ScoreChange: number;
    team1PrevScore: number;
    team2PrevScore: number;
    isSuccess: boolean;
    declarerIdx: number;
    bid: number;
    trumpSuit: 'S' | 'H' | 'D' | 'C';
  } | null;
}

export const SUIT_SYMBOLS: Record<Card['suit'], string> = {
  S: '♠',
  H: '♥',
  D: '♦',
  C: '♣',
};

export const SUIT_NAMES: Record<Card['suit'], string> = {
  S: 'Spades',
  H: 'Hearts',
  D: 'Diamonds',
  C: 'Clubs',
};

export const RANK_ORDER = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
