import React from "react";
import { GameState, Card, SUIT_SYMBOLS, SUIT_NAMES } from "../types";
import { Sparkles } from "lucide-react";

interface TrumpDeclarationModalProps {
  gameState: GameState;
  yourPosition: number | null;
  yourHand: Card[];
  onDeclareTrump: (suit: Card["suit"]) => void;
}

export default function TrumpDeclarationModal({
  gameState,
  yourPosition,
  yourHand,
  onDeclareTrump,
}: TrumpDeclarationModalProps) {
  const currentTurnIdx = gameState.currentTurnIdx;
  const isMyTurn = yourPosition !== null && yourPosition === currentTurnIdx;

  const suits: { suit: Card["suit"]; symbol: string; name: string; color: string }[] = [
    { suit: "S", symbol: SUIT_SYMBOLS.S, name: SUIT_NAMES.S, color: "text-white border-white/10 bg-black/40 hover:bg-black/60" },
    { suit: "H", symbol: SUIT_SYMBOLS.H, name: SUIT_NAMES.H, color: "text-rose-400 border-white/10 bg-black/40 hover:bg-black/60" },
    { suit: "D", symbol: SUIT_SYMBOLS.D, name: SUIT_NAMES.D, color: "text-rose-400 border-white/10 bg-black/40 hover:bg-black/60" },
    { suit: "C", symbol: SUIT_SYMBOLS.C, name: SUIT_NAMES.C, color: "text-white border-white/10 bg-black/40 hover:bg-black/60" },
  ];

  const declarerName = gameState.players.find(p => p.position === gameState.highestBidderIdx)?.name || "Unknown Player";

  return (
    <div className="fixed inset-0 z-50 bg-[#0a1f1d]/90 sm:bg-[#0a1f1d]/75 sm:backdrop-blur-sm flex items-center justify-center p-0 lg:p-4">
      <div className="w-full h-full sm:h-auto sm:max-w-md bg-[#142d2a] sm:border sm:border-white/10 rounded-none sm:rounded-3xl p-4 sm:p-8 shadow-none sm:shadow-2xl relative overflow-y-auto z-50 flex flex-col justify-center my-auto modal-compact-container">
        {/* Glowing background circle */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="modal-compact-layout">
          {/* Column 1: Header and Hand */}
          <div>
            <div className="text-center mb-5 modal-compact-header">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-400/20 mb-2 font-mono">
                <Sparkles className="w-3.5 h-3.5" /> Trump Declaration
              </div>
              <h2 className="text-2xl font-black font-display text-slate-100">
                Declare Trump Suit
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                <span className="text-emerald-300 font-bold">{declarerName}</span> won the bidding round at <span className="text-emerald-300 font-bold">{gameState.highestBid} tricks</span> and must designate the trump suit.
              </p>
            </div>

            {/* Your 5-Card Hand */}
            <div className="bg-black/25 p-4 rounded-xl border border-white/5 mb-5 text-center modal-compact-hand">
              <span className="block text-[10px] font-bold uppercase tracking-widest text-emerald-400 font-mono mb-2.5">
                Your Hand (Dealt 5 Cards):
              </span>
              <div className="flex justify-center gap-2">
                {yourHand && yourHand.length > 0 ? (
                  yourHand.slice(0, 5).map((card, idx) => {
                    const isRed = card.suit === "H" || card.suit === "D";
                    const symbol = SUIT_SYMBOLS[card.suit] || card.suit;
                    return (
                      <div
                        key={idx}
                        className="w-12 h-18 bg-white rounded-lg shadow-md flex flex-col justify-between p-1.5 border border-slate-200 select-none text-left modal-compact-card"
                      >
                        <span className={`text-[10px] font-black font-mono leading-none ${isRed ? "text-red-500" : "text-slate-900"}`}>
                          {card.rank}
                        </span>
                        <span className={`text-xl font-black font-mono self-center leading-none suit-symbol ${isRed ? "text-red-500" : "text-slate-900"}`}>
                          {symbol}
                        </span>
                        <span className={`text-[10px] font-black font-mono leading-none rotate-180 self-end ${isRed ? "text-red-500" : "text-slate-900"}`}>
                          {card.rank}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <span className="text-xs text-white/30 font-mono italic">No cards dealt yet</span>
                )}
              </div>
            </div>
          </div>

          {/* Column 2: Selections */}
          <div>
            {isMyTurn ? (
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-wider text-white/30 font-mono mb-3 text-center">
                  Select one suit:
                </span>
                <div className="grid grid-cols-2 gap-3 modal-compact-suits-grid">
                  {suits.map((suitItem) => (
                    <button
                      key={suitItem.suit}
                      onClick={() => onDeclareTrump(suitItem.suit)}
                      className={`border p-4 rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer hover:shadow active:scale-95 h-24 modal-compact-suit-button ${suitItem.color}`}
                    >
                      <span className="text-4xl font-extrabold select-none leading-none suit-symbol">
                        {suitItem.symbol}
                      </span>
                      <span className="text-[10px] font-black tracking-widest uppercase mt-2 font-mono suit-name">
                        {suitItem.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-sm font-mono text-white/30 bg-black/40 border border-white/5 rounded-xl">
                <span className="animate-pulse">
                  Waiting for {declarerName} to select Trump suit...
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
