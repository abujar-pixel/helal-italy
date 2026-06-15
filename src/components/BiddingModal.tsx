import React from "react";
import { GameState, Card, SUIT_SYMBOLS } from "../types";
import { Sparkles, MessageSquareCode, ArrowUpRight } from "lucide-react";

interface BiddingModalProps {
  gameState: GameState;
  yourPosition: number | null;
  yourHand: Card[];
  onPlaceBid: (bid: number | "PASS") => void;
}

export default function BiddingModal({
  gameState,
  yourPosition,
  yourHand,
  onPlaceBid,
}: BiddingModalProps) {
  const currentTurnIdx = gameState.currentTurnIdx;
  const isMyTurn = yourPosition !== null && yourPosition === currentTurnIdx;

  // Find maximum bid placed so far
  const currentMaxBid = gameState.highestBid || 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#0a1f1d]/90 sm:bg-[#0a1f1d]/75 sm:backdrop-blur-sm flex items-center justify-center p-0 sm:p-2.5">
      <div className="w-full h-full sm:h-auto sm:max-w-sm bg-[#142d2a] sm:border sm:border-white/10 rounded-none sm:rounded-3xl p-4 sm:p-8 shadow-none sm:shadow-2xl relative overflow-y-auto z-50 flex flex-col justify-center my-auto modal-compact-container">
        {/* Decorative corner flash */}
        <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="modal-compact-layout">
          {/* Column 1: Header and Hand */}
          <div>
            <div className="text-center mb-2.5 sm:mb-5 modal-compact-header">
              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full text-[9px] sm:text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20 mb-1">
                <Sparkles className="w-3 h-3" /> Bidding Phase
              </div>
              <h2 className="text-lg sm:text-2xl font-black font-display text-slate-100 uppercase tracking-tight">
                Place Your Bid
              </h2>
              <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 max-w-[280px] mx-auto leading-normal">
                Min bid starts at <span className="text-emerald-400 font-bold">7</span> tricks. Each subsequent bid must be higher.
              </p>
            </div>

            {/* Your 5-Card Hand */}
            <div className="bg-black/25 p-2 sm:p-4 rounded-xl border border-white/5 mb-2.5 sm:mb-5 text-center modal-compact-hand">
              <span className="block text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-mono mb-1.5">
                Your Hand (First 5 Cards):
              </span>
              <div className="flex justify-center gap-1 sm:gap-2">
                {yourHand && yourHand.length > 0 ? (
                  yourHand.slice(0, 5).map((card, idx) => {
                    const isRed = card.suit === "H" || card.suit === "D";
                    const symbol = SUIT_SYMBOLS[card.suit] || card.suit;
                    return (
                      <div
                        key={idx}
                        className="w-8 h-12 sm:w-12 sm:h-18 bg-white rounded shadow-md flex flex-col justify-between p-1 sm:p-1.5 border border-slate-200 select-none text-left modal-compact-card"
                      >
                        <span className={`text-[8px] sm:text-[10px] font-black font-mono leading-none ${isRed ? "text-red-500" : "text-slate-900"}`}>
                          {card.rank}
                        </span>
                        <span className={`text-sm sm:text-xl font-black font-mono self-center leading-none suit-symbol ${isRed ? "text-red-500" : "text-slate-900"}`}>
                          {symbol}
                        </span>
                        <span className={`text-[8px] sm:text-[10px] font-black font-mono leading-none rotate-180 self-end ${isRed ? "text-red-500" : "text-slate-900"}`}>
                          {card.rank}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <span className="text-[10px] text-white/30 font-mono italic">No cards dealt yet</span>
                )}
              </div>
            </div>
          </div>

          {/* Column 2: Status & Controls */}
          <div>
            {/* Current status listing */}
            <div className="space-y-1.5 bg-black/40 p-2 sm:p-4 rounded-xl border border-white/5 mb-3 sm:mb-6 modal-compact-status">
              <h3 className="text-[8px] sm:text-[10px] uppercase font-bold tracking-wider text-white/50 font-mono">
                Bids placed this round:
              </h3>
              <div className="grid grid-cols-2 gap-1.5 mt-1">
                {gameState.players.map((p) => {
                  const bid = gameState.bids[p.position];
                  const isCurrent = currentTurnIdx === p.position;

                  return (
                    <div
                      key={p.position}
                      className={`flex items-center justify-between px-2 py-1 rounded border text-[10px] sm:text-xs font-semibold modal-compact-status-row ${
                        isCurrent
                          ? "bg-emerald-500/10 border-emerald-500/40 text-emerald-300 shadow"
                          : "bg-[#142d2a] border-white/5 text-white/40"
                      }`}
                    >
                      <span className="truncate max-w-[65px] sm:max-w-[80px]">
                        {p.name}
                      </span>
                      <span className="font-mono font-bold leading-none">
                        {bid === null ? (
                          isCurrent ? "THINK..." : "WAIT"
                        ) : bid === "PASS" ? (
                          <span className="text-rose-400 font-bold uppercase text-[9px]">PASS</span>
                        ) : (
                          <span className="text-[#02b890] font-black">{bid}T</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bidding Buttons */}
            {isMyTurn ? (
              <div className="space-y-2 modal-compact-actions">
                <div className="grid grid-cols-3 gap-1.5">
                  {[7, 8, 9].map((bidOption) => {
                    const isTooLow = bidOption <= currentMaxBid;
                    return (
                      <button
                        key={bidOption}
                        disabled={isTooLow}
                        onClick={() => onPlaceBid(bidOption)}
                        className={`rounded-lg font-black text-xs transition-all cursor-pointer active:scale-95 text-center flex flex-col items-center justify-center border h-10 sm:h-14 ${
                          isTooLow
                            ? "bg-black/20 border-white/5 text-white/30 cursor-not-allowed"
                            : "bg-emerald-500 hover:bg-emerald-400 text-black border-none shadow-lg shadow-emerald-505/10"
                        }`}
                      >
                        <span className="text-base sm:text-lg leading-none">{bidOption}</span>
                        <span className="text-[8px] font-bold leading-none uppercase tracking-wide mt-0.5">TRICKS</span>
                      </button>
                    );
                  })}
                </div>

                {/* Pass Actions */}
                <button
                  onClick={() => onPlaceBid("PASS")}
                  className="w-full rounded-lg font-bold text-[10px] sm:text-xs uppercase tracking-widest transition-all cursor-pointer active:scale-[98] h-9 sm:h-11 bg-rose-500/20 text-rose-450 border border-rose-500/20 hover:bg-rose-500/30 font-mono"
                >
                  Pass
                </button>
              </div>
            ) : (
              <div className="py-2.5 text-center text-xs font-mono text-white/30 bg-black/40 border border-white/5 rounded-lg modal-compact-actions">
                <span className="animate-pulse tracking-wide uppercase">
                  Waiting for player turn...
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
