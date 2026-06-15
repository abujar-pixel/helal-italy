import React from "react";
import { GameState, SUIT_SYMBOLS, SUIT_NAMES } from "../types";
import { ChevronRight, Trophy, AlertCircle, TrendingUp, Sparkles } from "lucide-react";

interface RoundSummaryModalProps {
  gameState: GameState;
  onNextRound: () => void;
}

export default function RoundSummaryModal({
  gameState,
  onNextRound,
}: RoundSummaryModalProps) {
  const summary = gameState.lastRoundSummary;
  if (!summary) return null;

  const {
    team1Tricks,
    team2Tricks,
    team1ScoreChange,
    team2ScoreChange,
    team1PrevScore,
    team2PrevScore,
    isSuccess,
    declarerIdx,
    bid,
    trumpSuit,
  } = summary;

  const declarerPlayerName = gameState.players.find(p => p.position === declarerIdx)?.name || "Declarer";
  const isDeclarerTeam1 = declarerIdx === 0 || declarerIdx === 2;

  return (
    <div className="fixed inset-0 z-50 bg-[#0a1f1d]/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-lg bg-[#142d2a] border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden modal-compact-container">
        {/* Background glow banner */}
        <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500"></div>

        <div className="modal-compact-layout">
          {/* Column 1: Header and Splash */}
          <div>
            <div className="text-center mb-6 modal-compact-header">
              <div className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20 mb-2 font-mono">
                <Sparkles className="w-3.5 h-3.5" /> Round Scoreboard
              </div>
              <h2 className="text-2xl font-black font-display text-slate-100">
                Round Summary & Scoring
              </h2>
              <p className="text-xs text-slate-400 mt-1.5">
                Declarer <span className="text-emerald-300 font-bold">{declarerPlayerName}</span> bid <span className="text-amber-400 font-bold">{bid}</span> with Trump <span className="text-emerald-300 font-bold">{SUIT_NAMES[trumpSuit]} {SUIT_SYMBOLS[trumpSuit]}</span>.
              </p>
            </div>

            {/* Victory/Failure Card Splash */}
            <div className={`p-4 rounded-xl border text-center mb-6 modal-compact-splash ${
              isSuccess 
                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" 
                : "bg-rose-500/10 border-rose-500/20 text-rose-450"
            }`}>
              <div className="flex items-center justify-center gap-2 mb-1">
                {isSuccess ? <Trophy className="w-5 h-5 animate-bounce" /> : <AlertCircle className="w-5 h-5" />}
                <span className="text-xs font-black uppercase tracking-widest font-display">
                  {isSuccess ? "BID ACHIEVED!" : "BID FAILED!"}
                </span>
              </div>
              <p className="text-xs text-white/50">
                Team {isDeclarerTeam1 ? "1" : "2"} won <span className="text-white font-bold underline">{isDeclarerTeam1 ? team1Tricks : team2Tricks} out of 13 tricks</span>.
              </p>
            </div>
          </div>

          {/* Column 2: Score sheets and action buttons */}
          <div>
            {/* Scoring table comparisons */}
            <div className="space-y-4 mb-6 modal-compact-scores">
              {/* Team 1 Score Breakdown */}
              <div className="bg-black/40 p-4 rounded-xl border border-white/5 flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white uppercase tracking-wide">
                      Team 1
                    </span>
                    {isDeclarerTeam1 && (
                      <span className="text-[8px] uppercase font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1 py-0.2 rounded font-mono">
                        BID
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-white/40 font-mono mt-0.5 uppercase">
                    Tricks: {team1Tricks} • {team1PrevScore} → {team1PrevScore + team1ScoreChange}
                  </div>
                </div>

                <div className={`text-right flex flex-col items-end`}>
                  <span className={`text-base font-bold font-mono ${team1ScoreChange >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {team1ScoreChange >= 0 ? `+${team1ScoreChange}` : team1ScoreChange}
                  </span>
                </div>
              </div>

              {/* Team 2 Score Breakdown */}
              <div className="bg-black/40 p-4 rounded-xl border border-white/5 flex justify-between items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white uppercase tracking-wide">
                      Team 2
                    </span>
                    {!isDeclarerTeam1 && (
                      <span className="text-[8px] uppercase font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-1 py-0.2 rounded font-mono">
                        BID
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-white/40 font-mono mt-0.5 uppercase">
                    Tricks: {team2Tricks} • {team2PrevScore} → {team2PrevScore + team2ScoreChange}
                  </div>
                </div>

                <div className={`text-right flex flex-col items-end`}>
                  <span className={`text-base font-bold font-mono ${team2ScoreChange >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                    {team2ScoreChange >= 0 ? `+${team2ScoreChange}` : team2ScoreChange}
                  </span>
                </div>
              </div>
            </div>

            {/* Progression Action Trigger */}
            <button
              onClick={onNextRound}
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 text-[#0a1f1d] font-black rounded-xl shadow-lg transition-all active:scale-[98] flex items-center justify-center gap-2 cursor-pointer h-12 uppercase text-xs tracking-widest modal-compact-actions"
            >
              START NEXT ROUND <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
