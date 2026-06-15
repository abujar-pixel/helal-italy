import React from "react";
import { GameState } from "../types";
import { Crown, RotateCcw, Award, Sparkles } from "lucide-react";

interface GameOverModalProps {
  gameState: GameState;
  onRestart: () => void;
}

export default function GameOverModal({
  gameState,
  onRestart,
}: GameOverModalProps) {
  const winner = gameState.winnerTeam;
  if (!winner) return null;

  const isTeam1Winner = winner === 1;

  return (
    <div className="fixed inset-0 z-50 bg-[#0a1f1d]/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#142d2a] border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden text-center modal-compact-container">
        {/* Glowing background halo */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="modal-compact-layout">
          {/* Column 1: Crown icon, header message */}
          <div className="flex flex-col items-center">
            <div className="w-20 h-20 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mb-4 animate-bounce shrink-0 shadow-lg modal-compact-crown-wrapper">
              <Crown className="w-10 h-10" />
            </div>

            <div className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-white/10 mb-2 font-mono">
              <Sparkles className="w-3.5 h-3.5" /> Match Complete
            </div>
            <h2 className="text-3xl font-black font-display text-white mt-1">
              Team {winner} Wins!
            </h2>
            <p className="text-xs text-white/50 mt-1.5 max-w-[280px]">
              Team {winner} successfully reached the score limit of <span className="text-emerald-400 font-bold">{gameState.pointsLimit} score</span> first.
            </p>
          </div>

          {/* Column 2: Final Scores Board compare, action button */}
          <div>
            {/* Final Board comparison */}
            <div className="bg-black/40 px-4 py-4 rounded-xl border border-white/5 my-6 flex justify-around items-center modal-compact-scores">
              <div className="flex flex-col items-center">
                <span className={`text-[10px] uppercase font-bold tracking-widest font-mono ${isTeam1Winner ? "text-emerald-400" : "text-white/40"}`}>
                  Team 1
                </span>
                <span className={`text-2xl font-black font-mono mt-1 ${isTeam1Winner ? "text-emerald-400" : "text-white/60"}`}>
                  {gameState.team1Score} pts
                </span>
              </div>

              <div className="h-6 w-px bg-white/10"></div>

              <div className="flex flex-col items-center">
                <span className={`text-[10px] uppercase font-bold tracking-widest font-mono ${!isTeam1Winner ? "text-emerald-400" : "text-white/40"}`}>
                  Team 2
                </span>
                <span className={`text-2xl font-black font-mono mt-1 ${!isTeam1Winner ? "text-emerald-400" : "text-white/60"}`}>
                  {gameState.team2Score} pts
                </span>
              </div>
            </div>

            {/* Restart triggers */}
            <button
              onClick={onRestart}
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-[#0a1f1d] font-black rounded-xl shadow-lg active:scale-[98] transition-all flex items-center justify-center gap-2 cursor-pointer text-xs uppercase tracking-widest modal-compact-actions"
            >
              <RotateCcw className="w-4 h-4 text-[#0a1f1d]" /> RESTART
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
