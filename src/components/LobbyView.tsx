import React from "react";
import { Player, GameState } from "../types";
import { Users, Bot, User, Play, CheckCircle, Trophy, Sparkles } from "lucide-react";

interface LobbyViewProps {
  gameState: GameState | null;
  playerId: string;
  onJoin: (name: string, roomId: string) => void;
  onToggleReady: (isReady: boolean) => void;
  onAddBots: () => void;
  onAddBotToPosition: (position: number) => void;
  onRemoveBot: (position: number) => void;
  onForceStart: () => void;
  onSetPointsLimit: (limit: number) => void;
  isJoining: boolean;
}

export default function LobbyView({
  gameState,
  playerId,
  onJoin,
  onToggleReady,
  onAddBots,
  onAddBotToPosition,
  onRemoveBot,
  onForceStart,
  onSetPointsLimit,
  isJoining,
}: LobbyViewProps) {
  const [nameInput, setNameInput] = React.useState(() => {
    return localStorage.getItem("italy_player_name") || "";
  });
  const [roomInput, setRoomInput] = React.useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !roomInput.trim()) return;
    localStorage.setItem("italy_player_name", nameInput.trim());
    onJoin(nameInput.trim(), roomInput.trim().toUpperCase());
  };

  // Generate a random room code
  const handleRandomRoom = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    let code = "";
    for (let i = 0; i < 5; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setRoomInput(code);
  };

  if (!gameState) {
    // Stage 1: Room Selection Form
    return (
      <div className="flex flex-col items-center justify-center min-h-[100dvh] bg-[#0a1f1d] p-0 sm:p-4 text-slate-100 font-sans relative overflow-y-auto select-none">
        {/* Immersive Grid Pattern */}
        <div className="fixed inset-0 opacity-15 dot-matrix-bg pointer-events-none"></div>

        <div className="w-full min-h-[100dvh] sm:min-h-0 sm:h-auto sm:max-w-sm bg-[#142d2a] sm:border sm:border-white/10 rounded-none sm:rounded-3xl p-5 sm:p-6 shadow-none sm:shadow-2xl relative overflow-y-auto sm:overflow-hidden z-10 flex flex-col justify-center px-6 sm:px-8 py-8 sm:py-6">
          {/* Subtle background glow */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-[#142d2a]/10 rounded-full blur-3xl pointer-events-none"></div>

          <div className="text-center mb-2.5 sm:mb-6">
            <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20 mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Italian Partnership Trick-Taking
            </div>
            <h1 className="text-lg sm:text-3xl font-black tracking-tight font-display bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-400 bg-clip-text text-transparent leading-none">
              HELAL ITALY
            </h1>
            <p className="text-[9px] sm:text-xs text-emerald-350/70 mt-1 max-w-[280px] mx-auto leading-tight">
              Bidding 7, 8, or 9 • Intelligent AI Bots • Real-Time Play
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-2 sm:space-y-4">
            <div>
              <label htmlFor="name-input" className="block text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-emerald-400/80 mb-0.5 sm:mb-1 font-mono">
                Your Nickname
              </label>
              <div className="relative">
                <User className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-emerald-400/50" />
                <input
                  id="name-input"
                  type="text"
                  maxLength={16}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Enter your name..."
                  className="w-full pl-8 pr-2.5 py-1 sm:py-2.5 bg-[#0a1f1d] border border-white/10 rounded-lg focus:outline-none focus:border-emerald-500 text-[11px] sm:text-xs transition-colors text-slate-100 placeholder-white/20"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="room-input" className="block text-[8px] sm:text-[10px] font-bold uppercase tracking-widest text-emerald-400/80 mb-0.5 sm:mb-1 font-mono">
                Room Code
              </label>
              <div className="flex gap-1">
                <div className="relative flex-grow">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold font-mono text-emerald-400/40">
                    #
                  </span>
                  <input
                    id="room-input"
                    type="text"
                    maxLength={10}
                    value={roomInput}
                    onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
                    placeholder="ENTER CODE..."
                    className="w-full pl-6 pr-2.5 py-1 sm:py-2.5 bg-[#0a1f1d] border border-white/10 rounded-lg font-mono tracking-widest text-[11px] sm:text-xs focus:outline-none focus:border-emerald-500 transition-colors uppercase text-slate-100 placeholder-white/20"
                    required
                  />
                </div>
                <button
                  type="button"
                  onClick={handleRandomRoom}
                  className="px-2.5 py-1 sm:py-2.5 bg-white/5 hover:bg-white/10 text-emerald-300 rounded-lg text-[9px] sm:text-xs font-bold font-mono border border-white/10 transition-all flex items-center justify-center active:scale-95 cursor-pointer h-[28px] sm:h-[38px] leading-none"
                >
                  RANDOM
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isJoining}
              className="w-full py-1.5 sm:py-2.5 bg-emerald-500 hover:bg-emerald-400 text-[#0a1f1d] font-black rounded-lg shadow-lg shadow-emerald-500/10 transition-all active:scale-[98] flex items-center justify-center gap-1 cursor-pointer mt-1 disabled:opacity-50 text-[9px] sm:text-xs uppercase tracking-widest leading-none font-mono"
            >
              {isJoining ? (
                <>
                  <div className="w-3 h-3 border-2 border-[#0a1f1d]/20 border-t-[#0a1f1d] rounded-full animate-spin"></div>
                  CONNECTING...
                </>
              ) : (
                <>
                  <Play className="w-3 h-3 fill-current" />
                  JOIN ROOM
                </>
              )}
            </button>
          </form>

          {/* Guidelines Mini Panel */}
          <div className="hidden sm:block mt-6 pt-4 border-t border-white/5 text-[9px] text-white/40 leading-relaxed">
            <span className="font-bold text-emerald-400 mr-1 uppercase">HOW TO PLAY:</span> 
            Combine cards in partnerships of two. Make your move carefully. Keep bidding 7, 8, or 9 based on card analysis. Follow suit during active play!
          </div>
        </div>
      </div>
    );
  }

  // Stage 1.5: Inside Room Lobby (Wait for 4 players or start bots)
  const sortedPlayers = [...gameState.players].sort((a, b) => a.position - b.position);
  const myPlayer = gameState.players.find((p) => p.id === playerId);
  const isAllReady = gameState.players.length === 4 && gameState.players.every((p) => p.isReady);

  // Layout rendering of lobby room
  return (
    <div className="flex flex-col items-center justify-center min-h-[100dvh] bg-[#0a1f1d] p-0 sm:p-4 text-slate-100 font-sans relative overflow-y-auto select-none">
      {/* Immersive Grid Pattern */}
      <div className="fixed inset-0 opacity-20 dot-matrix-bg pointer-events-none"></div>

      <div className="w-full min-h-[100dvh] sm:min-h-0 sm:h-auto sm:max-w-xl bg-[#142d2a] sm:border sm:border-white/10 rounded-none sm:rounded-3xl p-4 px-4 sm:p-5 shadow-none sm:shadow-2xl relative z-10 flex flex-col justify-center gap-1.5 sm:gap-4 overflow-y-auto sm:overflow-hidden py-8 sm:py-5">
        <div className="flex flex-row justify-between items-center border-b border-white/5 pb-1 sm:pb-3 gap-2">
          <div>
            <h2 className="text-xs sm:text-xl font-bold tracking-tight text-emerald-400 font-display flex items-center gap-1.5 leading-none">
              LOBBY <span className="font-mono text-white bg-white/5 border border-white/10 px-1 py-0.5 rounded text-[8px] sm:text-[10px] font-bold">#{gameState.roomId}</span>
            </h2>
            <p className="text-[8px] sm:text-xs text-white/50 mt-0.5 leading-none">
              Target: <span className="text-emerald-300 font-bold">{gameState.pointsLimit} pts</span>
            </p>
          </div>

          {/* Points Target Selector */}
          <div className="flex items-center gap-0.5 bg-[#0a1f1d] p-0.5 rounded-md sm:rounded-xl border border-white/5">
            <span className="text-[6.5px] uppercase font-bold text-white/50 font-mono px-1 select-none leading-none">Limit:</span>
            {[30, 40, 50].map((pts) => (
              <button
                key={pts}
                onClick={() => onSetPointsLimit(pts)}
                className={`px-1 py-0.5 sm:px-2.5 sm:py-1 rounded text-[8px] sm:text-xs font-bold transition-all cursor-pointer leading-none ${
                  gameState.pointsLimit === pts
                    ? "bg-emerald-500 text-[#0a1f1d] shadow-md"
                    : "text-white/60 hover:text-white"
                }`}
              >
                {pts}
              </button>
            ))}
          </div>
        </div>

        {/* Players Grid */}
        <div className="grid grid-cols-2 gap-1 sm:gap-3">
          {[0, 1, 2, 3].map((pos) => {
            const player = sortedPlayers.find((p) => p.position === pos);
            const isMe = player?.id === playerId;
            const teamNum = pos % 2 === 0 ? "1" : "2";

            return (
              <div
                key={pos}
                className={`relative rounded-md sm:rounded-xl p-1 px-1.5 sm:p-3 border transition-all ${
                  player
                    ? "bg-[#0a1f1d] border-white/10"
                    : "bg-[#0a1f1d]/30 border-dashed border-white/5"
                }`}
              >
                {/* Team Badge */}
                <span className="absolute top-0.5 right-1 text-[55%] font-bold px-0.5 rounded bg-black/40 border border-white/5 text-white/40 font-mono leading-none">
                  T{teamNum}
                </span>

                {player ? (
                  <div className="space-y-0.5 sm:space-y-3">
                    <div className="flex items-center gap-1 sm:gap-2">
                      <div className={`w-4 h-4 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-[8px] sm:text-lg bg-[#0e2421] border ${
                        player.isBot 
                          ? "border-purple-500/20 shadow-[0_0_8px_rgba(168,85,247,0.1)] text-purple-400" 
                          : "border-emerald-500/20 shadow-[0_0_8px_rgba(16,185,129,0.1)] text-emerald-400"
                      }`}>
                        {player.isBot ? "🤖" : "🚀"}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-0.5">
                          <span className="text-[8px] sm:text-xs font-bold text-white leading-none block truncate max-w-[45px] sm:max-w-none">
                            {player.name}
                          </span>
                          {isMe && (
                            <span className="text-[4px] sm:text-[8px] font-extrabold uppercase bg-emerald-500/20 text-emerald-300 px-0.5 rounded font-mono border border-emerald-500/30 leading-none">
                              YOU
                            </span>
                          )}
                        </div>
                        <span className="text-[5.5px] sm:text-[8px] text-white/40 font-mono uppercase leading-none mt-0.5 block">
                          Pos {pos}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-0.5 border-t border-white/5 gap-1 select-none">
                      {player.isBot ? (
                        <>
                          <button
                            onClick={() => onRemoveBot(pos)}
                            className="text-[6px] sm:text-[9px] font-bold text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 px-1 py-0.5 rounded transition-all cursor-pointer uppercase tracking-wider font-mono leading-none"
                          >
                            × AI
                          </button>
                          <span className="flex items-center gap-0.5 text-[6px] sm:text-[8px] font-bold text-emerald-400 bg-emerald-500/10 px-1 py-0.5 rounded border border-emerald-500/20 leading-none uppercase">
                            READY
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[6px] sm:text-[8px] font-bold text-white/30 uppercase font-mono leading-none">
                            Status
                          </span>
                          {player.isReady ? (
                            <span className="text-[6px] sm:text-[8px] font-bold text-emerald-400 bg-emerald-500/10 px-1 py-0.5 rounded border border-emerald-500/20 uppercase font-mono leading-none">
                              READY
                            </span>
                          ) : (
                            <span className="text-[6px] sm:text-[8px] font-bold text-rose-400 bg-rose-500/10 px-1 py-0.5 rounded border border-rose-500/20 uppercase font-mono leading-none">
                              WAITING
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="h-5.5 sm:h-20 flex flex-row items-center justify-between gap-1 py-0.5">
                    <span className="text-[6px] sm:text-[10px] font-bold uppercase tracking-wider font-mono text-white/20">
                      Open slot
                    </span>
                    <button
                      onClick={() => onAddBotToPosition(pos)}
                      className="px-1 py-0.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/20 hover:border-emerald-500/40 rounded text-[6px] sm:text-[8px] font-mono tracking-wider transition-all active:scale-95 cursor-pointer flex items-center gap-0.5 uppercase leading-none"
                    >
                      <Bot className="w-1.5 h-1.5" /> + BOT
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Lobby Actions */}
        <div className="flex flex-row gap-1 sm:gap-3 mt-0.5">
          {myPlayer && (
            <button
              onClick={() => onToggleReady(!myPlayer.isReady)}
              className={`flex-1 py-1 sm:py-3 px-1 sm:px-4 font-bold rounded text-[8px] sm:text-xs uppercase tracking-wider transition-all active:scale-[98] cursor-pointer flex items-center justify-center gap-0.5 leading-none ${
                myPlayer.isReady
                  ? "bg-amber-600 hover:bg-amber-500 text-white shadow-md border border-amber-500/20"
                  : "bg-emerald-600 hover:bg-emerald-500 text-[#0a1f1d] font-black shadow-md border border-emerald-500/20"
              }`}
            >
              <CheckCircle className="w-2.5 h-2.5" />
              {myPlayer.isReady ? "CANCEL" : "READY"}
            </button>
          )}

          {gameState.players.length < 4 && (
            <button
              onClick={onAddBots}
              className="py-1 sm:py-3 px-1 sm:px-4 bg-white/5 hover:bg-white/10 text-emerald-300 font-bold rounded text-[8px] sm:text-xs uppercase tracking-wider transition-all active:scale-[98] flex items-center justify-center gap-0.5 border border-white/10 cursor-pointer leading-none"
            >
              <Bot className="w-2.5 h-2.5" />
              Add bots
            </button>
          )}

          <button
            onClick={onForceStart}
            className="py-1 sm:py-3 px-1 sm:px-4 bg-emerald-500 text-[#0a1f1d] font-black rounded text-[8px] sm:text-xs uppercase tracking-wider transition-all active:scale-[98] flex items-center justify-center gap-0.5 cursor-pointer shadow-md"
          >
            <Play className="w-2.5 h-2.5 fill-current" />
            Auto Play
          </button>
        </div>

        {/* Waiting indicators */}
        <div className="text-center leading-none mt-0.5">
          <p className="text-[6px] sm:text-[9px] text-white/35 font-mono uppercase">
            {gameState.players.length} / 4 PLAYERS •{" "}
            {isAllReady ? "Starting..." : "Waiting..."}
          </p>
        </div>
      </div>
    </div>
  );
}
