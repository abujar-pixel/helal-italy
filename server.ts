import express from "express";
import http from "http";
import { Server, Socket } from "socket.io";
import cors from "cors";
import path from "path";
import { Card, GameState, Player, PlayedCard, RANK_ORDER } from "./src/types.ts";

// Setup server structures
const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

// Internal Server Game Room Model
interface GameRoom {
  roomId: string;
  phase: "LOBBY" | "BIDDING" | "DECLARATION" | "PLAYING" | "ROUND_END" | "GAME_OVER";
  players: Player[];
  dealerIdx: number;
  currentTurnIdx: number;
  
  // Secret card deck and hands
  deck: Card[];
  hands: Record<string, Card[]>; // playerId -> cards
  
  // Bidding details
  bids: (number | "PASS" | null)[]; // size 4
  highestBidderIdx: number | null;
  highestBid: number | null;
  
  // Declaration details
  trumpSuit: "S" | "H" | "D" | "C" | null;
  
  // Play details
  playedCards: PlayedCard[];
  tricksWon: number[]; // size 4
  team1Tricks: number;
  team2Tricks: number;
  
  // Scores
  team1Score: number;
  team2Score: number;
  pointsLimit: number;
  
  // Results
  winnerTeam: 1 | 2 | null;
  lastRoundSummary: any;
  
  botTimeout?: NodeJS.Timeout;
}

const rooms = new Map<string, GameRoom>();

// Card Utilities
function createDeck(): Card[] {
  const suits: Card["suit"][] = ["S", "H", "D", "C"];
  const ranks: Card["rank"][] = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
  const deck: Card[] = [];
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

function shuffle(deck: Card[]): Card[] {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
}

function sortHand(hand: Card[]): Card[] {
  const suitOrder: Record<Card["suit"], number> = { S: 0, H: 1, D: 2, C: 3 };
  return [...hand].sort((a, b) => {
    if (a.suit !== b.suit) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    return RANK_ORDER.indexOf(a.rank) - RANK_ORDER.indexOf(b.rank);
  });
}

// Trick Winner Evaluator
function findWinningPlayedCard(played: PlayedCard[], trumpSuit: "S" | "H" | "D" | "C" | null): PlayedCard {
  if (played.length === 0) throw new Error("No cards played in trick");
  const ledSuit = played[0].card.suit;
  
  return played.reduce((best, current) => {
    const bestCard = best.card;
    const curCard = current.card;
    
    const isBestTrump = trumpSuit && bestCard.suit === trumpSuit;
    const isCurTrump = trumpSuit && curCard.suit === trumpSuit;
    
    if (isCurTrump && !isBestTrump) return current;
    if (!isCurTrump && isBestTrump) return best;
    
    if (isCurTrump && isCurTrump) {
      const bestRankVal = RANK_ORDER.indexOf(bestCard.rank);
      const curRankVal = RANK_ORDER.indexOf(curCard.rank);
      return curRankVal > bestRankVal ? current : best;
    }
    
    const isBestLed = bestCard.suit === ledSuit;
    const isCurLed = curCard.suit === ledSuit;
    
    if (isCurLed && !isBestLed) return current;
    if (!isCurLed && isBestLed) return best;
    
    if (isCurLed && isCurLed) {
      const bestRankVal = RANK_ORDER.indexOf(bestCard.rank);
      const curRankVal = RANK_ORDER.indexOf(curCard.rank);
      return curRankVal > bestRankVal ? current : best;
    }
    
    return best;
  });
}

// Bot Decision Logic
function evaluateHandForBidding(hand: Card[]): { bestSuit: Card["suit"]; strengthScore: number } {
  const suitCounts: Record<Card["suit"], number> = { S: 0, H: 0, D: 0, C: 0 };
  const suitHighPoints: Record<Card["suit"], number> = { S: 0, H: 0, D: 0, C: 0 };
  
  const highPoints: Record<Card["rank"], number> = {
    "A": 4, "K": 3, "Q": 2, "J": 1, "10": 0.5,
    "9": 0, "8": 0, "7": 0, "6": 0, "5": 0, "4": 0, "3": 0, "2": 0
  };
  
  for (const card of hand) {
    suitCounts[card.suit]++;
    suitHighPoints[card.suit] += highPoints[card.rank] || 0;
  }
  
  let bestSuit: Card["suit"] = "S";
  let maxScore = -1;
  
  const suits: Card["suit"][] = ["S", "H", "D", "C"];
  for (const suit of suits) {
    // Evaluation combines high cards and suit length (longer suit makes better trump)
    const score = suitHighPoints[suit] * 1.5 + suitCounts[suit] * 1.8;
    if (score > maxScore) {
      maxScore = score;
      bestSuit = suit;
    }
  }
  
  return { bestSuit, strengthScore: maxScore };
}

function getBotBidAction(hand: Card[], currentHighestBid: number | null, isLastAndAllPassed?: boolean): number | "PASS" {
  const { strengthScore } = evaluateHandForBidding(hand);
  
  let desiredBid = 0;
  if (strengthScore >= 18) desiredBid = 9;
  else if (strengthScore >= 13) desiredBid = 8;
  else if (strengthScore >= 8) desiredBid = 7;
  
  // If everyone passed and bot is forced to bid, bid 7
  if (isLastAndAllPassed && desiredBid < 7) {
    desiredBid = 7;
  }
  
  if (desiredBid < 7) {
    return "PASS";
  }
  
  const currentMax = currentHighestBid || 0;
  
  if (currentMax === 0) {
    // Starting the bidding, must be at least 7
    return desiredBid;
  }
  
  if (desiredBid > currentMax) {
    // If the bot wants to outbid, it increments currentMax by 1, but must stay in 7-9 bounds
    return Math.max(7, Math.min(desiredBid, currentMax + 1));
  }
  
  return "PASS";
}

function selectBotCardToPlay(hand: Card[], playedCards: PlayedCard[], trumpSuit: "S" | "H" | "D" | "C" | null, botPos: number): Card {
  if (hand.length === 0) throw new Error("No cards in bot hand");
  
  // Option A: Bot is leading the trick (first to play)
  if (playedCards.length === 0) {
    // Prefer highest non-trump card to win trick
    const nonTrumps = hand.filter(c => c.suit !== trumpSuit);
    if (nonTrumps.length > 0) {
      return nonTrumps.reduce((highest, card) => 
        RANK_ORDER.indexOf(card.rank) > RANK_ORDER.indexOf(highest.rank) ? card : highest
      );
    }
    // Only has trumps, play lowest trump
    return hand.reduce((lowest, card) => 
      RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
    );
  }
  
  // Option B: Bot is following cards
  const ledSuit = playedCards[0].card.suit;
  const matchLed = hand.filter(c => c.suit === ledSuit);
  const partnerPos = (botPos + 2) % 4;
  
  const winningPlay = findWinningPlayedCard(playedCards, trumpSuit);
  const partnerIsWinning = winningPlay.position === partnerPos;
  
  if (matchLed.length > 0) {
    // Must follow suit!
    if (partnerIsWinning) {
      // Partner wins so far, discard lowest of led suit to conserve power
      return matchLed.reduce((lowest, card) => 
        RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
      );
    } else {
      // Opponent is winning, try to beat their card if possible
      const winningRankVal = RANK_ORDER.indexOf(winningPlay.card.rank);
      const isWinningCardTrump = trumpSuit && winningPlay.card.suit === trumpSuit;
      
      if (isWinningCardTrump) {
        // Can't beat trump with led suit anyway, play lowest led card
        return matchLed.reduce((lowest, card) => 
          RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
        );
      }
      
      const potentialWinners = matchLed.filter(c => RANK_ORDER.indexOf(c.rank) > winningRankVal);
      if (potentialWinners.length > 0) {
        // Play lowest winning card of led suit
        return potentialWinners.reduce((lowest, card) => 
          RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
        );
      } else {
        // Cannot win, play lowest led card
        return matchLed.reduce((lowest, card) => 
          RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
        );
      }
    }
  } else {
    // Cannot follow suit! Discard or Trump.
    if (partnerIsWinning) {
      // Partner is winning: discard lowest non-trump card
      const nonTrumps = hand.filter(c => c.suit !== trumpSuit);
      if (nonTrumps.length > 0) {
        return nonTrumps.reduce((lowest, card) => 
          RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
        );
      }
      // Only has trump, play lowest trump
      return hand.reduce((lowest, card) => 
        RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
      );
    } else {
      // Opponent is winning: try to trump it!
      const trumps = hand.filter(c => c.suit === trumpSuit);
      if (trumps.length > 0) {
        // Evaluators
        const isWinningCardTrump = trumpSuit && winningPlay.card.suit === trumpSuit;
        if (isWinningCardTrump) {
          const winTrumpRankVal = RANK_ORDER.indexOf(winningPlay.card.rank);
          const beatingTrumps = trumps.filter(c => RANK_ORDER.indexOf(c.rank) > winTrumpRankVal);
          if (beatingTrumps.length > 0) {
            // Play lowest trump that beats opponent's trump
            return beatingTrumps.reduce((lowest, card) => 
              RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
            );
          }
        } else {
          // Play lowest trump to win
          return trumps.reduce((lowest, card) => 
            RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
          );
        }
      }
      
      // If no trumps or cannot trump to beat, play lowest non-trump
      const nonTrumps = hand.filter(c => c.suit !== trumpSuit);
      if (nonTrumps.length > 0) {
        return nonTrumps.reduce((lowest, card) => 
          RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
        );
      }
      return hand.reduce((lowest, card) => 
        RANK_ORDER.indexOf(card.rank) < RANK_ORDER.indexOf(lowest.rank) ? card : lowest
      );
    }
  }
}

// Room Utilities / Synchronizations
function getSanitizedGameState(room: GameRoom): GameState {
  return {
    roomId: room.roomId,
    phase: room.phase,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      isBot: p.isBot,
      position: p.position,
      isReady: p.isReady,
      isOnline: p.isOnline,
      cardCount: room.hands[p.id]?.length || 0,
    })),
    dealerIdx: room.dealerIdx,
    currentTurnIdx: room.currentTurnIdx,
    bids: room.bids,
    highestBidderIdx: room.highestBidderIdx,
    highestBid: room.highestBid,
    trumpSuit: room.trumpSuit,
    playedCards: room.playedCards,
    tricksWon: room.tricksWon,
    team1Tricks: room.team1Tricks,
    team2Tricks: room.team2Tricks,
    team1Score: room.team1Score,
    team2Score: room.team2Score,
    pointsLimit: room.pointsLimit,
    winnerTeam: room.winnerTeam,
    lastRoundSummary: room.lastRoundSummary,
  };
}

function sendStateToPlayer(roomId: string, playerId: string, socket: Socket) {
  const room = rooms.get(roomId);
  if (!room) return;
  const player = room.players.find(p => p.id === playerId);
  const position = player ? player.position : null;
  const hand = player ? (room.hands[player.id] || []) : [];
  
  socket.emit("game_sync", {
    gameState: getSanitizedGameState(room),
    yourHand: hand,
    yourPosition: position,
  });
}

function broadcastRoomState(roomId: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  
  const roomSockets = io.sockets.adapter.rooms.get(roomId);
  if (!roomSockets) return;
  
  for (const socketId of roomSockets) {
    const socket = io.sockets.sockets.get(socketId) as Socket;
    if (socket && socket.data && socket.data.playerId) {
      sendStateToPlayer(roomId, socket.data.playerId, socket);
    }
  }
}

// Game Rules State Transitions
function dealNewRound(room: GameRoom) {
  console.log(`Dealing new round inside room ${room.roomId}`);
  const deck = shuffle(createDeck());
  
  // Assign 5 cards first to each player
  room.players.forEach((p, index) => {
    const playerHand = deck.slice(index * 5, (index + 1) * 5);
    room.hands[p.id] = sortHand(playerHand);
  });
  
  // Save remaining deck elements (excluding first 20 cards)
  room.deck = deck.slice(20);
  
  // Reset game boards
  room.phase = "BIDDING";
  room.bids = [null, null, null, null];
  room.highestBidderIdx = null;
  room.highestBid = null;
  room.trumpSuit = null;
  room.playedCards = [];
  room.tricksWon = [0, 0, 0, 0];
  room.team1Tricks = 0;
  room.team2Tricks = 0;
  
  // Turn starts first left of dealer
  room.currentTurnIdx = (room.dealerIdx + 1) % 4;
}

function dealRemainingCards(room: GameRoom) {
  console.log(`Dealing remaining 8 cards inside room ${room.roomId}`);
  room.players.forEach((p, index) => {
    const additionalHand = room.deck.slice(index * 8, (index + 1) * 8);
    const existingHand = room.hands[p.id] || [];
    room.hands[p.id] = sortHand([...existingHand, ...additionalHand]);
  });
  // Clear remaining deck elements
  room.deck = [];
}

function finishBidding(room: GameRoom) {
  console.log(`Bidding finished inside room ${room.roomId}`);
  const isAtLeastOneBid = room.bids.some(b => b !== null && b !== "PASS");
  if (isAtLeastOneBid && room.highestBidderIdx !== null && room.highestBid !== null) {
    room.phase = "DECLARATION";
    room.currentTurnIdx = room.highestBidderIdx;
  } else {
    // If all players passed, the first player to start bidding MUST choose trump card (bid defaults to 7)
    // The first player is (room.dealerIdx + 1) % 4
    const firstPlayerIdx = (room.dealerIdx + 1) % 4;
    room.highestBidderIdx = firstPlayerIdx;
    room.highestBid = 7;
    room.phase = "DECLARATION";
    room.currentTurnIdx = firstPlayerIdx;
    console.log(`Everyone passed. Force first player (Pos ${firstPlayerIdx}) to choose trump card with auto-bid 7`);
  }
}

function checkBiddingRoundComplete(room: GameRoom): boolean {
  // Bidding is complete when all 4 players made an action (bid or pass)
  const bidsMadeCount = room.bids.filter(b => b !== null).length;
  return bidsMadeCount === 4;
}

function proceedToNextBiddingTurn(room: GameRoom) {
  // If a player has bid 9, no one can bid after 9, so bidding is immediately complete
  if (room.highestBid === 9) {
    finishBidding(room);
    return;
  }

  const activeBidsCount = room.bids.filter(b => b !== null).length;
  
  if (activeBidsCount === 4) {
    finishBidding(room);
    return;
  }
  
  room.currentTurnIdx = (room.currentTurnIdx + 1) % 4;
}

function checkRoundEnd(room: GameRoom) {
  // Check if all 13 tricks has been played
  const playerHandsLength = Object.values(room.hands).map(h => h.length);
  const totalCardsLeft = playerHandsLength.reduce((sum, len) => sum + len, 0);
  
  if (totalCardsLeft === 0) {
    // End of round scoring!
    console.log(`Round ended. Computing scores inside room ${room.roomId}`);
    
    const declarerIdx = room.highestBidderIdx!;
    const bidAmount = room.highestBid!;
    const isDeclarerTeam1 = declarerIdx === 0 || declarerIdx === 2;
    
    // Sum tricks
    const team1TotalTricks = room.tricksWon[0] + room.tricksWon[2];
    const team2TotalTricks = room.tricksWon[1] + room.tricksWon[3];
    
    let team1ScoreChange = 0;
    let team2ScoreChange = 0;
    let declarerSuccess = false;
    
    // Determine target tricks and scores according to HELAL ITALY specified rules (defender team must need 5 tricks for any bids)
    const defenderTarget = 5;
    const defenderScoreValue = 5;
    
    const bidderTarget = bidAmount;
    
    const bidderTricks = isDeclarerTeam1 ? team1TotalTricks : team2TotalTricks;
    const defenderTricks = isDeclarerTeam1 ? team2TotalTricks : team1TotalTricks;
    
    let bidderChange = 0;
    let defenderChange = 0;
    
    // Evaluate Bidding Team
    if (bidderTricks >= bidderTarget) {
      bidderChange = bidAmount;
      declarerSuccess = true;
    } else {
      bidderChange = -bidAmount;
      declarerSuccess = false;
    }
    
    // Evaluate Defending Team
    if (defenderTricks >= defenderTarget) {
      defenderChange = defenderScoreValue;
    } else {
      defenderChange = -defenderScoreValue;
    }
    
    if (isDeclarerTeam1) {
      team1ScoreChange = bidderChange;
      team2ScoreChange = defenderChange;
    } else {
      team2ScoreChange = bidderChange;
      team1ScoreChange = defenderChange;
    }
    
    const prevTeam1Score = room.team1Score;
    const prevTeam2Score = room.team2Score;
    
    room.team1Score += team1ScoreChange;
    room.team2Score += team2ScoreChange;
    
    room.lastRoundSummary = {
      team1Tricks: team1TotalTricks,
      team2Tricks: team2TotalTricks,
      team1ScoreChange,
      team2ScoreChange,
      team1PrevScore: prevTeam1Score,
      team2PrevScore: prevTeam2Score,
      isSuccess: declarerSuccess,
      declarerIdx,
      bid: bidAmount,
      trumpSuit: room.trumpSuit!,
    };
    
    room.phase = "ROUND_END";
    
    // Check if points limit exceeded
    const isTeam1Over = room.team1Score >= room.pointsLimit;
    const isTeam2Over = room.team2Score >= room.pointsLimit;
    
    if (isTeam1Over || isTeam2Over) {
      room.phase = "GAME_OVER";
      if (isTeam1Over && isTeam2Over) {
        // Tie breaker or standard winner is whoever has the higher score
        room.winnerTeam = room.team1Score > room.team2Score ? 1 : (room.team2Score > room.team1Score ? 2 : 1);
      } else {
        room.winnerTeam = isTeam1Over ? 1 : 2;
      }
    }
  }
}

function handleCompletedTrick(room: GameRoom) {
  const winnerPlay = findWinningPlayedCard(room.playedCards, room.trumpSuit);
  const winningPlayerIdx = winnerPlay.position;
  
  console.log(`Trick complete inside room ${room.roomId}. Winner is Position ${winningPlayerIdx}`);
  
  // IMMEDIATELY broadcast so everyone can see the 4th card that was played
  broadcastRoomState(room.roomId);
  
  // Reset trick board after a pause to allow clients to see who won last card
  setTimeout(() => {
    const curRoom = rooms.get(room.roomId);
    if (!curRoom) return;
    
    // Award trick inside the timeout so scores update when the trick is swept
    curRoom.tricksWon[winningPlayerIdx]++;
    curRoom.team1Tricks = curRoom.tricksWon[0] + curRoom.tricksWon[2];
    curRoom.team2Tricks = curRoom.tricksWon[1] + curRoom.tricksWon[3];
    
    curRoom.playedCards = [];
    
    // Winning player starts next trick
    curRoom.currentTurnIdx = winningPlayerIdx;
    
    // Check if round closed
    checkRoundEnd(curRoom);
    
    broadcastRoomState(curRoom.roomId);
    triggerBotTurnIfActive(curRoom.roomId);
  }, 2000); // 2.0 seconds delay so users can read the table before it gets swept
}

// Bot Automation Sequencer
function executeBotAction(roomId: string, botPlayer: Player) {
  const room = rooms.get(roomId);
  if (!room) return;
  if (room.currentTurnIdx !== botPlayer.position) return;
  
  const botIdx = botPlayer.position;
  const botHand = room.hands[botPlayer.id] || [];
  
  if (room.phase === "BIDDING") {
    // Is bot the last bidder and everyone else passed?
    const bidsSoFar = room.bids.filter(b => b !== null && b !== "PASS");
    const isLastAndAllPassed = (room.bids.filter(b => b !== null).length === 3) && (bidsSoFar.length === 0);
    
    const bidValue = getBotBidAction(botHand, room.highestBid, isLastAndAllPassed);
    
    room.bids[botIdx] = bidValue;
    if (bidValue !== "PASS") {
      room.highestBid = bidValue;
      room.highestBidderIdx = botIdx;
    }
    
    console.log(`Bot-${botPlayer.name} placed bid: ${bidValue}`);
    proceedToNextBiddingTurn(room);
    
    broadcastRoomState(roomId);
    triggerBotTurnIfActive(roomId);
  } else if (room.phase === "DECLARATION") {
    const { bestSuit } = evaluateHandForBidding(botHand);
    room.trumpSuit = bestSuit;
    dealRemainingCards(room);
    room.phase = "PLAYING";
    room.currentTurnIdx = room.highestBidderIdx!; // Declarer leads first trick
    
    console.log(`Bot-${botPlayer.name} declared Trump: ${bestSuit}`);
    
    broadcastRoomState(roomId);
    triggerBotTurnIfActive(roomId);
  } else if (room.phase === "PLAYING") {
    if (botHand.length === 0) return;
    
    const cardToPlay = selectBotCardToPlay(botHand, room.playedCards, room.trumpSuit, botIdx);
    
    // Play card
    room.hands[botPlayer.id] = botHand.filter(c => !(c.suit === cardToPlay.suit && c.rank === cardToPlay.rank));
    room.playedCards.push({
      playerId: botPlayer.id,
      card: cardToPlay,
      position: botIdx,
    });
    
    console.log(`Bot-${botPlayer.name} played: ${cardToPlay.rank}${cardToPlay.suit}`);
    
    if (room.playedCards.length === 4) {
      handleCompletedTrick(room);
    } else {
      room.currentTurnIdx = (room.currentTurnIdx + 1) % 4;
      broadcastRoomState(roomId);
      triggerBotTurnIfActive(roomId);
    }
  }
}

function triggerBotTurnIfActive(roomId: string) {
  const room = rooms.get(roomId);
  if (!room) return;
  if (room.phase === "LOBBY" || room.phase === "GAME_OVER" || room.phase === "ROUND_END") return;
  
  const currentTurnPlayer = room.players.find(p => p.position === room.currentTurnIdx);
  if (!currentTurnPlayer) return;
  
  // Bot plays if botPlayer is bot OR player is offline
  if (currentTurnPlayer.isBot || !currentTurnPlayer.isOnline) {
    if (room.botTimeout) {
      clearTimeout(room.botTimeout);
    }
    
    const delay = currentTurnPlayer.isBot ? 1200 : 12000; // 12 seconds grace period for human players who are temporarily offline
    
    room.botTimeout = setTimeout(() => {
      const freshRoom = rooms.get(roomId);
      if (!freshRoom) return;
      const freshPlayer = freshRoom.players.find(p => p.position === freshRoom.currentTurnIdx);
      if (!freshPlayer) return;
      
      if (freshPlayer.isBot || !freshPlayer.isOnline) {
        executeBotAction(roomId, freshPlayer);
      }
    }, delay);
  }
}

// Bot management creators
function fillRoomWithBots(room: GameRoom) {
  const names = ["Chef Luigi", "Gianna", "Marco", "Sandro", "Paola", "Rosa"];
  let botNameIdx = Math.floor(Math.random() * names.length);
  
  for (let pos = 0; pos < 4; pos++) {
    const hasPlayer = room.players.some(p => p.position === pos);
    if (!hasPlayer) {
      const botId = `bot_${pos}_${Math.random().toString(36).substr(2, 5)}`;
      const randomName = names[(botNameIdx++) % names.length];
      room.players.push({
        id: botId,
        name: randomName,
        isBot: true,
        position: pos,
        isReady: true,
        isOnline: true,
        cardCount: 0,
      });
    }
  }
}

function fillSpecificSeatWithBot(room: GameRoom, pos: number) {
  const names = ["Chef Luigi", "Gianna", "Marco", "Sandro", "Paola", "Rosa"];
  const takenNames = room.players.map(p => p.name);
  const availableNames = names.filter(n => !takenNames.includes(n));
  const chosenName = availableNames.length > 0 
    ? availableNames[Math.floor(Math.random() * availableNames.length)] 
    : names[Math.floor(Math.random() * names.length)];

  const hasPlayer = room.players.some(p => p.position === pos);
  if (!hasPlayer) {
    const botId = `bot_${pos}_${Math.random().toString(36).substring(2, 7)}`;
    room.players.push({
      id: botId,
      name: chosenName,
      isBot: true,
      position: pos,
      isReady: true,
      isOnline: true,
      cardCount: 0,
    });
  }
}

// Socket Connection handling
io.on("connection", (socket: Socket) => {
  console.log(`Player connected on socket: ${socket.id}`);
  
  socket.on("join_room", ({ roomId, playerId, name, isReconnecting }) => {
    // Normalize room code
    const rId = roomId.trim().toUpperCase();
    socket.data.roomId = rId;
    socket.data.playerId = playerId;
    socket.data.name = name;
    
    socket.join(rId);
    
    let room = rooms.get(rId);
    if (!room) {
      // Create new game room
      room = {
        roomId: rId,
        phase: "LOBBY",
        players: [],
        dealerIdx: 0,
        currentTurnIdx: 0,
        deck: [],
        hands: {},
        bids: [],
        highestBidderIdx: null,
        highestBid: null,
        trumpSuit: null,
        playedCards: [],
        tricksWon: [0, 0, 0, 0],
        team1Tricks: 0,
        team2Tricks: 0,
        team1Score: 0,
        team2Score: 0,
        pointsLimit: 30, // Default to 30 as specified by user default
        winnerTeam: null,
        lastRoundSummary: null,
      };
      rooms.set(rId, room);
      console.log(`Created new room: ${rId}`);
    }
    
    // Check if player already exists in the room (for isOnline sync, reconnection)
    let existingPlayer = room.players.find(p => p.id === playerId);
    
    if (existingPlayer) {
      existingPlayer.isOnline = true;
      existingPlayer.name = name; // Update name in case they changed it
      console.log(`Player ${name} (${playerId}) reconnected to room ${rId}`);
    } else {
      // Room size full checker
      const humanAndBotCount = room.players.length;
      if (humanAndBotCount >= 4 && room.phase !== "LOBBY") {
        socket.emit("room_error", "Game has already started.");
        return;
      }
      if (humanAndBotCount >= 4) {
        socket.emit("room_error", "Room is full.");
        return;
      }
      
      // Resolve free position index
      const filledPositions = room.players.map(p => p.position);
      let freePosition = 0;
      for (let i = 0; i < 4; i++) {
        if (!filledPositions.includes(i)) {
          freePosition = i;
          break;
        }
      }
      
      existingPlayer = {
        id: playerId,
        name,
        isBot: false,
        position: freePosition,
        isReady: false,
        isOnline: true,
        cardCount: 0,
      };
      room.players.push(existingPlayer);
      console.log(`Player ${name} registered at Position ${freePosition} in room ${rId}`);
    }
    
    // Sort players by position index for unified circle views
    room.players.sort((a, b) => a.position - b.position);
    
    // Send state the join socket
    sendStateToPlayer(rId, playerId, socket);
    // Broadcast other sockets
    broadcastRoomState(rId);
  });
  
  socket.on("add_bots", () => {
    const { roomId } = socket.data;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "LOBBY") return;
    
    fillRoomWithBots(room);
    room.players.sort((a, b) => a.position - b.position);
    
    broadcastRoomState(roomId);
  });

  socket.on("add_bot", ({ position }) => {
    const { roomId } = socket.data;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "LOBBY") return;
    
    const hasPlayer = room.players.some(p => p.position === position);
    if (!hasPlayer && room.players.length < 4) {
      fillSpecificSeatWithBot(room, position);
      room.players.sort((a, b) => a.position - b.position);
      broadcastRoomState(roomId);
    }
  });

  socket.on("remove_bot", ({ position }) => {
    const { roomId } = socket.data;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "LOBBY") return;
    
    const botIdx = room.players.findIndex(p => p.position === position && p.isBot);
    if (botIdx !== -1) {
      const bot = room.players[botIdx];
      room.players.splice(botIdx, 1);
      delete room.hands[bot.id];
      console.log(`Bot-${bot.name} removed from position ${position}`);
      
      room.players.sort((a, b) => a.position - b.position);
      broadcastRoomState(roomId);
    }
  });
  
  socket.on("ready_player", ({ isReady }) => {
    const { roomId, playerId } = socket.data;
    if (!roomId || !playerId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    const player = room.players.find(p => p.id === playerId);
    if (player) {
      player.isReady = isReady;
      console.log(`Player ${player.name} ready status: ${isReady}`);
      
      // Auto start if all players are ready and we have 4 players
      const allReady = room.players.filter(p => !p.isReady).length === 0;
      if (allReady && room.players.length === 4 && room.phase === "LOBBY") {
        room.phase = "BIDDING";
        room.dealerIdx = Math.floor(Math.random() * 4);
        dealNewRound(room);
      }
      
      broadcastRoomState(roomId);
      triggerBotTurnIfActive(roomId);
    }
  });

  socket.on("set_points_limit", ({ pointsLimit }) => {
    const { roomId } = socket.data;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "LOBBY") return;
    if (pointsLimit === 30 || pointsLimit === 40 || pointsLimit === 50) {
      room.pointsLimit = pointsLimit;
      console.log(`Room ${roomId} points limit set to: ${pointsLimit}`);
      broadcastRoomState(roomId);
    }
  });
  
  socket.on("start_game_force", () => {
    const { roomId } = socket.data;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "LOBBY") return;
    
    // Auto fill remaining chairs with bots
    fillRoomWithBots(room);
    room.players.sort((a, b) => a.position - b.position);
    
    // Set all players to ready
    room.players.forEach(p => p.isReady = true);
    
    room.dealerIdx = Math.floor(Math.random() * 4);
    dealNewRound(room);
    
    broadcastRoomState(roomId);
    triggerBotTurnIfActive(roomId);
  });
  
  socket.on("place_bid", ({ bid }) => {
    const { roomId, playerId } = socket.data;
    if (!roomId || !playerId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "BIDDING") return;
    
    const player = room.players.find(p => p.id === playerId);
    if (!player || player.position !== room.currentTurnIdx) return;
    
    const pIdx = player.position;
    
    // Check if valid bid
    const currentMax = room.highestBid || 0;
    const isPass = bid === "PASS";
    
    // All players can pass freely. If they do, the first player to start bidding chooses trump card.
    
    if (!isPass) {
      const bidNum = Number(bid);
      if (bidNum !== 7 && bidNum !== 8 && bidNum !== 9) {
        socket.emit("game_error", "Invalid bid. Bids must be 7, 8, or 9.");
        return;
      }
      if (bidNum <= currentMax) {
        socket.emit("game_error", "Your bid must exceed the current highest bid.");
        return;
      }
      
      room.bids[pIdx] = bidNum;
      room.highestBid = bidNum;
      room.highestBidderIdx = pIdx;
    } else {
      room.bids[pIdx] = "PASS";
    }
    
    console.log(`Player ${player.name} bid: ${bid}`);
    proceedToNextBiddingTurn(room);
    
    broadcastRoomState(roomId);
    triggerBotTurnIfActive(roomId);
  });
  
  socket.on("declare_trump", ({ suit }) => {
    const { roomId, playerId } = socket.data;
    if (!roomId || !playerId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "DECLARATION") return;
    
    const player = room.players.find(p => p.id === playerId);
    if (!player || player.position !== room.currentTurnIdx) return;
    
    if (suit !== "S" && suit !== "H" && suit !== "D" && suit !== "C") {
      socket.emit("game_error", "Invalid suit declaration.");
      return;
    }
    
    room.trumpSuit = suit;
    dealRemainingCards(room);
    room.phase = "PLAYING";
    room.currentTurnIdx = room.highestBidderIdx!; // Declarer starts the play
    
    console.log(`Player ${player.name} declared Trump: ${suit}`);
    
    broadcastRoomState(roomId);
    triggerBotTurnIfActive(roomId);
  });
  
  socket.on("play_card", ({ card }: { card: Card }) => {
    const { roomId, playerId } = socket.data;
    if (!roomId || !playerId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "PLAYING") return;
    
    const player = room.players.find(p => p.id === playerId);
    if (!player || player.position !== room.currentTurnIdx) return;
    
    const pIdx = player.position;
    const pHand = room.hands[playerId] || [];
    
    // Verify Card is in Hand
    const cardIdx = pHand.findIndex(c => c.suit === card.suit && c.rank === card.rank);
    if (cardIdx === -1) {
      socket.emit("game_error", "Card not in your hand!");
      return;
    }
    
    // Verify Follow-Suit rules
    if (room.playedCards.length > 0) {
      const ledSuit = room.playedCards[0].card.suit;
      if (card.suit !== ledSuit) {
        // Did they have led suit card in hand?
        const hasLedSuit = pHand.some(c => c.suit === ledSuit);
        if (hasLedSuit) {
          socket.emit("game_error", "Rules dictate you MUST follow the suit led!");
          return;
        }
      }
    }
    
    // Play the card!
    room.hands[playerId].splice(cardIdx, 1);
    room.playedCards.push({
      playerId,
      card,
      position: pIdx,
    });
    
    console.log(`Player ${player.name} played card: ${card.rank}${card.suit}`);
    
    if (room.playedCards.length === 4) {
      handleCompletedTrick(room);
    } else {
      room.currentTurnIdx = (room.currentTurnIdx + 1) % 4;
      broadcastRoomState(roomId);
      triggerBotTurnIfActive(roomId);
    }
  });
  
  socket.on("next_round", () => {
    const { roomId } = socket.data;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "ROUND_END") return;
    
    // Shift the dealer clockwise
    room.dealerIdx = (room.dealerIdx + 1) % 4;
    dealNewRound(room);
    
    broadcastRoomState(roomId);
    triggerBotTurnIfActive(roomId);
  });
  
  socket.on("restart_game", () => {
    const { roomId } = socket.data;
    if (!roomId) return;
    const room = rooms.get(roomId);
    if (!room) return;
    
    if (room.phase !== "GAME_OVER") return;
    
    // Keep exact players, reset score
    room.team1Score = 0;
    room.team2Score = 0;
    room.winnerTeam = null;
    room.lastRoundSummary = null;
    room.phase = "LOBBY";
    
    // Reset Ready statuses
    room.players.forEach(p => {
      p.isReady = p.isBot; // bots are ready immediately, humans toggle again
    });
    
    broadcastRoomState(roomId);
  });
  
  socket.on("disconnect", () => {
    console.log(`Player disconnected: ${socket.id}`);
    const { roomId, playerId } = socket.data;
    if (roomId && playerId) {
      const room = rooms.get(roomId);
      if (room) {
        const player = room.players.find(p => p.id === playerId);
        if (player) {
          player.isOnline = false;
          console.log(`Player ${player.name} set to offline`);
          
          // If game is in play and it was that disconnected player's turn, activate bot fallback
          if (room.phase !== "LOBBY" && room.phase !== "GAME_OVER" && room.currentTurnIdx === player.position) {
            triggerBotTurnIfActive(roomId);
          }
          
          broadcastRoomState(roomId);
        }
      }
    }
  });
});

// Configure Vite middleware inside Express for Development environment
async function initServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Setting up Express with Vite Development Server middleware");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Serving static production build from /dist folder");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    
    // SPA catch-all router
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
  
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[OK] Server running successfully on port ${PORT}`);
  });
}

initServer().catch((err) => {
  console.error("Fatal Error initializing application server: ", err);
});
