import React from "react";
import { GameState, Card, Player, PlayedCard, SUIT_SYMBOLS, SUIT_NAMES, RANK_ORDER } from "../types";
import { Shield, Sparkles, AlertCircle, RefreshCw, Trophy, Crown, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, SignalZero } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Local helper to evaluate the winning card of a trick to slide towards them
function determineWinnerIdx(playedCards: PlayedCard[], trumpSuit: "S" | "H" | "D" | "C" | null): number {
  if (playedCards.length === 0) return 0;
  const ledSuit = playedCards[0].card.suit;
  
  const winningPlay = playedCards.reduce((best, current) => {
    const bestCard = best.card;
    const curCard = current.card;
    
    const isBestTrump = trumpSuit && bestCard.suit === trumpSuit;
    const isCurTrump = trumpSuit && curCard.suit === trumpSuit;
    
    if (isCurTrump && !isBestTrump) return current;
    if (!isCurTrump && isBestTrump) return best;
    
    if (isCurTrump && isBestTrump) {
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

  return winningPlay.position;
}

interface MainGameTableProps {
  gameState: GameState;
  yourPosition: number | null;
  yourHand: Card[];
  playerId: string;
  onPlayCard: (card: Card) => void;
  onLeaveRoom: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export default function MainGameTable({
  gameState,
  yourPosition,
  yourHand,
  playerId,
  onPlayCard,
  onLeaveRoom,
  isMuted,
  onToggleMute,
}: MainGameTableProps) {
  // Track the most recent trick winner to fly the cards towards them
  const [lastWinner, setLastWinner] = React.useState<number | null>(null);

  React.useEffect(() => {
    if (gameState.playedCards.length === 4) {
      try {
        const winnerPos = determineWinnerIdx(gameState.playedCards, gameState.trumpSuit);
        setLastWinner(winnerPos);
      } catch (err) {
        console.error("Error finding trick winner:", err);
      }
    }
  }, [gameState.playedCards, gameState.trumpSuit]);

  // Seat rotation: map absolute positions to visual layout coordinates (Bottom, Right, Top, Left)
  // local occupant (yourPosition) is always BOTTOM
  const localPos = yourPosition !== null ? yourPosition : 0;
  
  const bottomPlayerIdx = localPos;
  const rightPlayerIdx = (localPos + 1) % 4;
  const topPlayerIdx = (localPos + 2) % 4;
  const leftPlayerIdx = (localPos + 3) % 4;

  const getPlayerAtIdx = (idx: number): Player | undefined => {
    return gameState.players.find(p => p.position === idx);
  };

  const bottomPlayer = getPlayerAtIdx(bottomPlayerIdx);
  const rightPlayer = getPlayerAtIdx(rightPlayerIdx);
  const topPlayer = getPlayerAtIdx(topPlayerIdx);
  const leftPlayer = getPlayerAtIdx(leftPlayerIdx);

  // Match played cards to visual layout position slots
  const getPlayedCardAtIdx = (idx: number): PlayedCard | undefined => {
    return gameState.playedCards.find(pc => pc.position === idx);
  };

  const bottomPlayed = getPlayedCardAtIdx(bottomPlayerIdx);
  const rightPlayed = getPlayedCardAtIdx(rightPlayerIdx);
  const topPlayed = getPlayedCardAtIdx(topPlayerIdx);
  const leftPlayed = getPlayedCardAtIdx(leftPlayerIdx);

  // Cards UI Helpers
  const getSuitColor = (suit: Card["suit"]) => {
    return suit === "H" || suit === "D" ? "text-red-500 fill-red-500" : "text-slate-205 fill-slate-205";
  };
  
  const getSuitSymbol = (suit: Card["suit"]) => SUIT_SYMBOLS[suit];

  const handleCardClick = (card: Card) => {
    if (gameState.phase !== "PLAYING") return;
    if (gameState.currentTurnIdx !== localPos) return;
    onPlayCard(card);
  };

  // Helper check for active state
  const isPlayerTurn = (idx: number) => {
    return gameState.currentTurnIdx === idx && (gameState.phase === "PLAYING" || gameState.phase === "BIDDING" || gameState.phase === "DECLARATION");
  };

  // Team identification:
  // Team 1: Pos 0 & 2 (which includes bottom and top if localPos is 0 or 2, else is left and right)
  const isMyTeamTeam1 = localPos === 0 || localPos === 2;
  const myTeamTricks = isMyTeamTeam1 ? gameState.team1Tricks : gameState.team2Tricks;
  const oppTeamTricks = isMyTeamTeam1 ? gameState.team2Tricks : gameState.team1Tricks;
  
  const myTeamScore = isMyTeamTeam1 ? gameState.team1Score : gameState.team2Score;
  const oppTeamScore = isMyTeamTeam1 ? gameState.team2Score : gameState.team1Score;

  // Helper to map absolute positions to layout role
  const getWinnerRole = (): "bottom" | "top" | "left" | "right" | null => {
    if (lastWinner === null) return null;
    if (lastWinner === bottomPlayerIdx) return "bottom";
    if (lastWinner === topPlayerIdx) return "top";
    if (lastWinner === leftPlayerIdx) return "left";
    if (lastWinner === rightPlayerIdx) return "right";
    return null;
  };

  // Animate card slide to the winning player's location upon trick clear
  const getExitTransition = (slot: "bottom" | "top" | "left" | "right") => {
    const isDesktop = typeof window !== "undefined" && window.innerWidth >= 640;
    const winnerRole = getWinnerRole();
    
    if (!winnerRole) {
      return { opacity: 0, scale: 0.8, transition: { duration: 0.3 } };
    }

    // Coordinates of each winner role relative to the center grid area
    let dx = 0;
    let dy = 0;

    const topY = isDesktop ? -180 : -110;
    const bottomY = isDesktop ? 180 : 110;
    const leftX = isDesktop ? -260 : -130;
    const rightX = isDesktop ? 260 : 130;

    switch (winnerRole) {
      case "top":
        dx = isDesktop ? -120 : -50;
        dy = topY;
        break;
      case "bottom":
        dx = isDesktop ? 120 : 50;
        dy = bottomY;
        break;
      case "left":
        dx = leftX;
        dy = 0;
        break;
      case "right":
        dx = rightX;
        dy = 0;
        break;
    }

    // Adjust dx and dy to make it relative to the specific card slot
    if (slot === "top") dy -= (isDesktop ? -40 : -25);
    if (slot === "bottom") dy -= (isDesktop ? 40 : 25);
    if (slot === "left") dx -= (isDesktop ? -40 : -25);
    if (slot === "right") dx -= (isDesktop ? 40 : 25);

    return {
      x: dx,
      y: dy,
      scale: 0.35,
      opacity: 0,
      rotate: winnerRole === "left" || winnerRole === "top" ? -45 : 45,
      transition: {
        duration: 0.8,
        ease: [0.16, 1, 0.3, 1] // sleek custom ease-out cubic/quart
      }
    };
  };

  // Render a player card content
  const renderCardContent = (card: Card) => {
    const isRed = card.suit === "H" || card.suit === "D";
    return (
      <div className="flex h-full w-full flex-col justify-between" style={{ contentVisibility: "auto" }}>
        <span className={`text-[9px] sm:text-xs font-bold font-mono leading-none ${isRed ? "text-red-500" : "text-slate-900"}`}>
          {card.rank}
        </span>
        <span className={`text-sm sm:text-2xl font-bold font-mono text-center self-center leading-none ${isRed ? "text-red-500" : "text-slate-900"}`}>
          {getSuitSymbol(card.suit)}
        </span>
        <span className={`text-[9px] sm:text-xs font-bold font-mono leading-none text-right rotate-180 ${isRed ? "text-red-500" : "text-slate-900"}`}>
          {card.rank}
        </span>
      </div>
    );
  };

  // Render player circular badges
  const renderPlayerBadge = (player: Player | undefined, position: "BOTTOM" | "RIGHT" | "TOP" | "LEFT") => {
    if (!player) {
      return (
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 rounded-full border border-dashed border-white/10 bg-black/40 flex items-center justify-center text-[10px] text-white/30 font-mono font-bold">
            VOID
          </div>
        </div>
      );
    }

    const isTurn = isPlayerTurn(player.position);
    const isOffline = !player.isOnline;
    const isDealer = gameState.dealerIdx === player.position;

    return (
      <div className="flex flex-col items-center select-none" style={{ contentVisibility: "auto" }}>
        <div className="relative">
          {/* Circular picture frame */}
          <div className={`w-10 h-10 sm:w-14 sm:h-14 rounded-full border-[3px] sm:border-4 flex items-center justify-center bg-slate-800 text-xl sm:text-2xl transition-all shadow-xl relative ${
            isTurn 
              ? "border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)]" 
              : gameState.highestBidderIdx === player.position && gameState.highestBid !== null
              ? "border-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.4)]"
              : isOffline 
              ? "border-rose-500/50 grayscale opacity-60" 
              : "border-white/10"
          }`}>
            {player.isBot ? "🤖" : "🚀"}

            {/* Offline indicator badge */}
            {isOffline && (
              <span className="absolute -bottom-1 -right-1 p-0.5 bg-rose-600 border border-slate-900 rounded-full text-white">
                <Shield className="w-2 h-2 sm:w-2.5 sm:h-2.5" />
              </span>
            )}

            {/* Bidder markup indicator overlay */}
            {gameState.highestBidderIdx === player.position && gameState.highestBid !== null && (
              <span className="absolute -top-1 -left-1 w-4 sm:w-5 h-4 sm:h-5 bg-amber-500 text-slate-950 rounded-full flex items-center justify-center text-[8px] sm:text-[9px] font-black border border-slate-900 shadow font-mono animate-bounce" title={`${player.name} bid ${gameState.highestBid}`}>
                {gameState.highestBid}
              </span>
            )}

            {/* Dealer icon badge overlay */}
            {isDealer && (
              <span className="absolute -top-1 -right-1 w-4 sm:w-5 h-4 sm:h-5 bg-yellow-500 text-slate-950 rounded-full flex items-center justify-center text-[8px] sm:text-[9px] font-black border border-slate-900 shadow font-mono">
                D
              </span>
            )}
          </div>
        </div>

        {/* Name and State indicator */}
        <div className="text-center mt-0.5 sm:mt-1">
          <div className="flex items-center justify-center gap-1 leading-none">
            <span className="text-[10px] sm:text-xs font-bold text-white drop-shadow truncate max-w-[65px] sm:max-w-[90px]">
              {player.name}
            </span>
            {player.id === playerId && (
              <span className="text-[7px] sm:text-[8px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1 rounded font-mono">
                YOU
              </span>
            )}
          </div>

          <div className="flex items-center justify-center gap-1.5 leading-none mt-0.5">
            {isTurn ? (
              <span className="text-[8px] sm:text-[9px] text-emerald-400 font-bold uppercase tracking-widest animate-pulse">
                Thinking...
              </span>
            ) : (
              <span className="text-[8px] sm:text-[9px] text-white/50 font-mono">
                Cards: <span className="text-emerald-400 font-bold">{player.cardCount}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Deck Sorting helpers to help user filter and read cards
  const trumpText = gameState.trumpSuit ? `${SUIT_NAMES[gameState.trumpSuit]} ${getSuitSymbol(gameState.trumpSuit)}` : "None";
  const declarerNickname = gameState.highestBidderIdx !== null ? gameState.players.find(p => p.position === gameState.highestBidderIdx)?.name : "None";

  return (
    <div className="w-full h-[100dvh] max-h-[100dvh] flex flex-col justify-between p-1 select-none relative overflow-hidden" style={{ contentVisibility: "auto" }}>
      
      {/* Top Strip: Symmetrical modular scores + Trump Info beside Sound icon */}
      <div className="relative flex justify-between items-center bg-[#142d2a]/95 border border-white/10 rounded-lg px-2 sm:px-3 shadow-lg h-11 sm:h-14 shrink-0 z-20 select-none">
        
        {/* Left: Scoreboard & Tricks (Matching Trump container styling & height) */}
        <div className="flex items-center gap-1.5 sm:gap-2 truncate z-10">
          {/* We vs Opp Score Pill */}
          <div className="flex items-center gap-1.5 bg-[#081e1c]/95 border border-emerald-500/30 px-2 sm:px-3 rounded-md shadow-md h-7 sm:h-10 text-[9.5px] sm:text-xs">
            <span className="text-white font-extrabold leading-none">
              WE: <span className="text-emerald-400 font-mono font-black">{myTeamScore}</span>
            </span>
            <span className="h-3 w-px bg-white/20"></span>
            <span className="text-rose-300 font-extrabold leading-none">
              OPP: <span className="text-rose-400 font-mono font-black">{oppTeamScore}</span>
            </span>
            <span className="text-white/40 text-[8px] sm:text-[9.5px] font-normal font-mono">/{gameState.pointsLimit}</span>
          </div>

          {/* Current Tricks Pill */}
          <div className="flex items-center gap-1.5 bg-[#081e1c]/95 border border-emerald-500/30 px-2 sm:px-3 rounded-md shadow-md h-7 sm:h-10 text-[9.5px] sm:text-xs font-mono">
            <span className="text-white/50 font-bold uppercase text-[7px] sm:text-[9px] tracking-wider leading-none">TRICKS:</span>
            <span className="text-emerald-400 font-black leading-none">{myTeamTricks} - {oppTeamTricks}</span>
          </div>
        </div>

        {/* Right Info Section: Trump & Bid Details Beside Sound & Exit Controllers */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 z-10">
          {/* Active Trump, Bid & Bidder Name Display */}
          {gameState.phase === "PLAYING" && gameState.trumpSuit ? (
            <div className="flex items-center gap-1 sm:gap-1.5 bg-[#081e1c]/95 border border-emerald-500/30 px-1.5 sm:px-2 rounded-md shadow-md h-7 sm:h-10 text-[9.5px] sm:text-xs font-black leading-none font-mono">
              {/* Trump Suit Card Badge */}
              <div className="flex items-center justify-center w-5 h-6 sm:w-7 sm:h-9 bg-white rounded border border-slate-300 shadow-sm select-none shrink-0">
                <span className={`text-sm sm:text-xl font-black leading-none ${
                  gameState.trumpSuit === "H" || gameState.trumpSuit === "D" ? "text-red-500" : "text-slate-900"
                }`}>
                  {getSuitSymbol(gameState.trumpSuit)}
                </span>
              </div>
              
              <span className="text-white/30 px-0.5 select-none font-sans font-normal text-[8px] sm:text-xs">|</span>
              
              {/* Bid amount */}
              <span className="text-amber-400 font-extrabold tracking-tight shrink-0">
                {gameState.highestBid} Bids
              </span>
              
              <span className="text-white/30 px-0.5 select-none font-sans font-normal text-[8px] sm:text-xs">|</span>
              
              {/* Bidder name */}
              <span className="text-emerald-300 font-extrabold max-w-[40px] sm:max-w-[80px] truncate" title={declarerNickname}>
                {declarerNickname}
              </span>
            </div>
          ) : gameState.highestBid ? (
            <div className="flex items-center gap-1 bg-[#081e1c]/95 border border-emerald-500/30 px-2 sm:px-3 rounded-md shadow-md h-7 sm:h-10 text-amber-400 font-mono text-[9.5px] sm:text-xs leading-none">
              <span className="text-amber-500/60 font-bold uppercase text-[7px] sm:text-[9px] tracking-wider leading-none">BID:</span>
              <span className="font-extrabold">{gameState.highestBid}</span>
              <span className="text-white/20 select-none font-sans font-normal font-mono">|</span>
              <span className="text-emerald-300 font-bold truncate max-w-[40px] sm:max-w-[70px]">{declarerNickname}</span>
            </div>
          ) : (
            <div className="flex items-center px-2 sm:px-3 rounded-md shadow-md h-7 sm:h-10 text-[7.5px] sm:text-[9.5px] text-[#05e9ce]/40 font-black tracking-widest font-mono uppercase bg-[#081e1c]/95 border border-emerald-500/30">
              Bidding Phase
            </div>
          )}

          {/* Sound controller */}
          <button
            onClick={onToggleMute}
            className="bg-[#081e1c]/95 hover:bg-white/10 text-emerald-300 hover:text-white rounded-md border border-emerald-500/30 shadow-md transition-all active:scale-95 cursor-pointer flex items-center justify-center text-[11px] sm:text-xs h-7 sm:h-10 w-7 sm:w-10 font-mono leading-none"
            title={isMuted ? "Unmute Sound" : "Mute Sound"}
          >
            {isMuted ? "🔇" : "🔊"}
          </button>

          {/* Exit Button */}
          <button
            onClick={onLeaveRoom}
            className="px-2 sm:px-3 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 hover:text-white border border-rose-500/20 rounded-md shadow-md h-7 sm:h-10 flex items-center justify-center text-[9px] sm:text-[10px] font-black tracking-wider transition-all cursor-pointer font-sans"
          >
            EXIT
          </button>
        </div>
      </div>

      {/* Middle Section: Felt Game Card Table Arena – Expands to fill all available space */}
      <div className="flex-1 flex items-center justify-center relative min-h-0 w-full overflow-hidden my-1">
        
        {/* Felt board container - fluidly takes up all space */}
        <div className="w-full h-full bg-gradient-to-b from-[#1b4332] to-[#081c15] rounded-xl sm:rounded-2xl border-[4px] sm:border-[6px] border-[#2d6a4f] shadow-[0_0_30px_rgba(0,0,0,0.6),inset_0_0_20px_rgba(0,0,0,0.6)] relative flex items-center justify-center transition-all">
          
          {/* Inner decorative concentrate border line */}
          <div className="absolute inset-4 border border-dashed border-white/5 rounded-lg pointer-events-none"></div>

          {/* TRUMP WATERMARK INSIDE ARENA */}
          {gameState.trumpSuit && (
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none opacity-[0.02]">
              <span className="text-[140px] font-black leading-none text-white">
                {getSuitSymbol(gameState.trumpSuit)}
              </span>
            </div>
          )}

          {/* 1. TOP PLAYER PORTRAIT SLOT */}
          <div className="absolute top-1 sm:top-2.5 left-[25%] -translate-x-1/2 z-10 animate-fade-in">
            {renderPlayerBadge(topPlayer, "TOP")}
          </div>

          {/* 2. RIGHT PLAYER PORTRAIT SLOT */}
          <div className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 animate-fade-in">
            {renderPlayerBadge(rightPlayer, "RIGHT")}
          </div>

          {/* 3. LEFT PLAYER PORTRAIT SLOT */}
          <div className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 animate-fade-in">
            {renderPlayerBadge(leftPlayer, "LEFT")}
          </div>

          {/* 4. BOTTOM PLAYER PORTRAIT SLOT */}
          <div className="absolute bottom-1 sm:bottom-2.5 left-[75%] -translate-x-1/2 z-10 animate-fade-in">
            {renderPlayerBadge(bottomPlayer, "BOTTOM")}
          </div>

          {/* CARD ARENA GRID (T, B, L, R SLOTS arrangement in cross in center) */}
          <div className="relative w-[130px] h-[130px] sm:w-[180px] sm:h-[180px] flex items-center justify-center scale-90 sm:scale-100">
            
            {/* Played card slot rotations to match physical feeling */}
            {/* Top played card slot */}
            <div className="absolute top-1 left-1/2 -translate-x-1/2 transform -rotate-3 transition-all z-10 w-[34px] h-[48px] sm:w-14 sm:h-20 flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                {topPlayed ? (
                  <motion.div
                    key={`${topPlayed.card.rank}_${topPlayed.card.suit}`}
                    initial={{ scale: 0.5, opacity: 0, y: -30 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={getExitTransition("top")}
                    className="w-[34px] h-[48px] sm:w-14 sm:h-20 bg-white rounded-lg shadow-xl border border-slate-200 flex flex-col justify-between p-0.5 sm:p-1.5 relative pointer-events-none"
                    style={{ contentVisibility: "auto" }}
                  >
                    {renderCardContent(topPlayed.card)}
                  </motion.div>
                ) : (
                  <div className="w-[34px] h-[48px] sm:w-14 sm:h-20 rounded-lg border-[1.5px] sm:border-2 border-dashed border-emerald-800/40 flex items-center justify-center text-[8px] sm:text-xs font-mono font-bold uppercase tracking-wider text-emerald-800/30 scale-95 select-none">
                    WAIT
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Bottom played card slot */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 transform rotate-2 transition-all z-10 w-[34px] h-[48px] sm:w-14 sm:h-20 flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                {bottomPlayed ? (
                  <motion.div
                    key={`${bottomPlayed.card.rank}_${bottomPlayed.card.suit}`}
                    initial={{ scale: 0.5, opacity: 0, y: 30 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={getExitTransition("bottom")}
                    className="w-[34px] h-[48px] sm:w-14 sm:h-20 bg-white rounded-lg shadow-xl border border-slate-200 flex flex-col justify-between p-0.5 sm:p-1.5 relative pointer-events-none"
                    style={{ contentVisibility: "auto" }}
                  >
                    {renderCardContent(bottomPlayed.card)}
                  </motion.div>
                ) : (
                  <div className="w-[34px] h-[48px] sm:w-14 sm:h-20 rounded-lg border-[1.5px] sm:border-2 border-dashed border-emerald-800/40 flex items-center justify-center text-[8px] sm:text-xs font-mono font-bold uppercase tracking-wider text-emerald-800/30 scale-95 select-none">
                    WAIT
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Left played card slot */}
            <div className="absolute left-1 top-1/2 -translate-y-1/2 transform rotate-6 transition-all z-10 w-[34px] h-[48px] sm:w-14 sm:h-20 flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                {leftPlayed ? (
                  <motion.div
                    key={`${leftPlayed.card.rank}_${leftPlayed.card.suit}`}
                    initial={{ scale: 0.5, opacity: 0, x: -30 }}
                    animate={{ scale: 1, opacity: 1, x: 0 }}
                    exit={getExitTransition("left")}
                    className="w-[34px] h-[48px] sm:w-14 sm:h-20 bg-white rounded-lg shadow-xl border border-slate-200 flex flex-col justify-between p-0.5 sm:p-1.5 relative pointer-events-none"
                    style={{ contentVisibility: "auto" }}
                  >
                    {renderCardContent(leftPlayed.card)}
                  </motion.div>
                ) : (
                  <div className="w-[34px] h-[48px] sm:w-14 sm:h-20 rounded-lg border-[1.5px] sm:border-2 border-dashed border-emerald-800/40 flex items-center justify-center text-[8px] sm:text-xs font-mono font-bold uppercase tracking-wider text-emerald-800/30 scale-95 select-none">
                    WAIT
                  </div>
                )}
              </AnimatePresence>
            </div>

            {/* Right played card slot */}
            <div className="absolute right-1 top-1/2 -translate-y-1/2 transform -rotate-6 transition-all z-10 w-[34px] h-[48px] sm:w-14 sm:h-20 flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                {rightPlayed ? (
                  <motion.div
                    key={`${rightPlayed.card.rank}_${rightPlayed.card.suit}`}
                    initial={{ scale: 0.5, opacity: 0, x: 30 }}
                    animate={{ scale: 1, opacity: 1, x: 0 }}
                    exit={getExitTransition("right")}
                    className="w-[34px] h-[48px] sm:w-14 sm:h-20 bg-white rounded-lg shadow-xl border border-slate-200 flex flex-col justify-between p-0.5 sm:p-1.5 relative pointer-events-none"
                    style={{ contentVisibility: "auto" }}
                  >
                    {renderCardContent(rightPlayed.card)}
                  </motion.div>
                ) : (
                  <div className="w-[34px] h-[48px] sm:w-14 sm:h-20 rounded-lg border-[1.5px] sm:border-2 border-dashed border-emerald-800/40 flex items-center justify-center text-[8px] sm:text-xs font-mono font-bold uppercase tracking-wider text-emerald-800/30 scale-95 select-none">
                    WAIT
                  </div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Section: HUD, Your Hands Horizontal Area - More compact size to give table prime focus */}
      <div className="shrink-0 w-full bg-[#142d2a] border-t border-white/15 px-2 py-1 sm:py-1.5 flex flex-col gap-0.5 shadow-2xl relative z-10">
        <div className="flex justify-between items-center px-1">
          <div className="flex items-center gap-1">
            <span className="text-[9px] sm:text-[10px] font-black uppercase text-emerald-400 font-mono tracking-widest">
              YOUR HAND:
            </span>
            <span className="text-[9px] sm:text-[10px] text-white/40 font-mono font-bold">
              ({yourHand.length} cards)
            </span>
          </div>

          {gameState.currentTurnIdx === localPos && gameState.phase === "PLAYING" && (
            <div className="flex items-center gap-1 shrink-0 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20">
              <span className="text-[9px] sm:text-[10px] font-black tracking-widest text-emerald-400 animate-pulse uppercase leading-none">
                YOUR TURN
              </span>
              {/* Green indicator pulse dot */}
              <span className="w-1 h-1 bg-emerald-500 rounded-full shadow-[0_0_8px_rgba(16,185,129,1)]"></span>
            </div>
          )}
        </div>

        {/* Horizontal scrollable hand panel with compact but highly usable touch-cards */}
        <div className="flex gap-1 sm:gap-2 overflow-x-auto py-0.5 px-0.5 no-scrollbar scroll-smooth min-h-[76px] sm:min-h-[88px] items-center justify-start md:justify-center">
          {yourHand.length > 0 ? (
            yourHand.map((card, i) => {
              const isRed = card.suit === "H" || card.suit === "D";
              const isMyTurn = gameState.currentTurnIdx === localPos && gameState.phase === "PLAYING";
              
              // Validate follow-suit eligibility
              let isLocked = false;
              if (isMyTurn && gameState.playedCards.length > 0) {
                const ledSuit = gameState.playedCards[0].card.suit;
                if (card.suit !== ledSuit) {
                  const hasLedSuitInHand = yourHand.some(c => c.suit === ledSuit);
                  if (hasLedSuitInHand) {
                    isLocked = true;
                  }
                }
              }

              return (
                <button
                  key={`${card.rank}_${card.suit}_${i}`}
                  disabled={!isMyTurn || isLocked}
                  onClick={() => handleCardClick(card)}
                  className={`w-[44px] sm:w-[50px] h-[66px] sm:h-[76px] shrink-0 bg-white rounded-md shadow-md flex flex-col justify-between p-1 text-left border relative transition-all active:scale-95 cursor-pointer select-none card-hover-effect border-slate-200 ${
                    isMyTurn && !isLocked
                      ? "ring-1.5 ring-emerald-500 scale-102 -translate-y-1 sm:-translate-y-1.5 font-black"
                      : isLocked
                      ? "opacity-30 grayscale-[50%] cursor-not-allowed bg-slate-150 border-slate-300"
                      : "opacity-90 hover:opacity-100"
                  }`}
                  style={{ contentVisibility: "auto" }}
                >
                  <span className={`text-[10px] sm:text-[11px] font-extrabold font-mono leading-none ${isRed ? "text-red-500" : "text-slate-900"}`}>
                    {card.rank}
                  </span>
                  
                  <span className={`text-lg sm:text-xl font-black font-mono self-center leading-none ${isRed ? "text-red-500" : "text-slate-900"}`}>
                    {getSuitSymbol(card.suit)}
                  </span>
                  
                  <div className="flex justify-between items-end leading-none w-full">
                    <span className="text-[6px] sm:text-[7px] text-slate-400 font-mono scale-90 leading-none">
                      {SUIT_NAMES[card.suit].substring(0, 4)}
                    </span>
                    <span className={`text-[10px] sm:text-[11px] font-extrabold font-mono leading-none rotate-180 ml-auto ${isRed ? "text-red-500" : "text-slate-900"}`}>
                      {card.rank}
                    </span>
                  </div>

                  {/* Suit Lock Overlay block */}
                  {isLocked && (
                    <div className="absolute inset-x-0 bottom-0 bg-red-950/95 text-red-300 py-0.5 rounded-b-md text-[7px] sm:text-[8px] font-black text-center tracking-wider leading-none">
                      LOCK
                    </div>
                  )}
                </button>
              );
            })
          ) : (
            <div className="text-xs text-slate-500 font-mono text-center w-full py-4 uppercase">
              No cards in hand. Wait for new deal.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
