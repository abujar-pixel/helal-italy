import React from "react";
import { io, Socket } from "socket.io-client";
import { Card, GameState } from "./types";
import LobbyView from "./components/LobbyView";
import MainGameTable from "./components/MainGameTable";
import BiddingModal from "./components/BiddingModal";
import TrumpDeclarationModal from "./components/TrumpDeclarationModal";
import RoundSummaryModal from "./components/RoundSummaryModal";
import GameOverModal from "./components/GameOverModal";
import { RefreshCw, Play, Volume2, VolumeX, Info, Sparkles, X } from "lucide-react";

// Setup unique client identity for disconnections/reconnections compatibility
function getOrCreatePlayerId(): string {
  let id = localStorage.getItem("italy_player_uuid");
  if (!id) {
    id = "p_" + Math.random().toString(36).substring(2, 11);
    localStorage.setItem("italy_player_uuid", id);
  }
  return id;
}

// Low-overhead browser Audio synthesizer
const playSynthSound = (type: "card" | "bid" | "trump" | "score" | "win" | "lose" | "trump_card" | "over_trump", isMuted: boolean) => {
  if (isMuted) return;
  try {
    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    const now = ctx.currentTime;
    
    if (type === "card") {
      // Short woody click element
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(150, now + 0.12);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === "over_trump") {
      // High-intensity ascending riser dual sweep for competitive over-trumping!
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(440, now); // A4
      osc.frequency.exponentialRampToValueAtTime(1760, now + 0.3); // A6 sweep
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);

      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.type = "triangle";
      subOsc.frequency.setValueAtTime(554.37, now); // C#5
      subOsc.frequency.exponentialRampToValueAtTime(2217.46, now + 0.3); // C#7
      subGain.gain.setValueAtTime(0.1, now);
      subGain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      subOsc.start(now);
      subOsc.stop(now + 0.35);
    } else if (type === "trump_card") {
      // High sparkling space-chime indicating a trump card has been played!
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(659.25, now); // E5
      osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.15); // E6 sweep
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);

      // Supplementary sub-harmony blip
      const subOsc = ctx.createOscillator();
      const subGain = ctx.createGain();
      subOsc.connect(subGain);
      subGain.connect(ctx.destination);
      subOsc.type = "sine";
      subOsc.frequency.setValueAtTime(987.77, now); // B5
      subOsc.frequency.setValueAtTime(1174.66, now + 0.06); // D6
      subGain.gain.setValueAtTime(0.08, now);
      subGain.gain.exponentialRampToValueAtTime(0.01, now + 0.22);
      subOsc.start(now);
      subOsc.stop(now + 0.22);
    } else if (type === "bid") {
      // Gentle chime sweep
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(660, now + 0.25);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === "trump") {
      // Rich announcement bell
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.setValueAtTime(650, now + 0.08);
      osc.frequency.setValueAtTime(780, now + 0.16);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      osc.start(now);
      osc.stop(now + 0.35);
    } else if (type === "score") {
      // Brief reward blip
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else if (type === "win") {
      // Major upbeat melody
      const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
      notes.forEach((freq, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.setValueAtTime(freq, now + idx * 0.12);
        g.gain.setValueAtTime(0.15, now + idx * 0.12);
        g.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.12 + 0.3);
        o.start(now + idx * 0.12);
        o.stop(now + idx * 0.12 + 0.3);
      });
    } else if (type === "lose") {
      // Sad downward glide
      osc.type = "sine";
      osc.frequency.setValueAtTime(293.66, now); // D4
      osc.frequency.linearRampToValueAtTime(146.83, now + 0.55); // D3
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  } catch (e) {
    console.warn("Synth failed to output check context triggers: ", e);
  }
};

interface GameToast {
  id: string;
  message: string;
  type: "info" | "success" | "warning";
}

export default function App() {
  const [socket, setSocket] = React.useState<Socket | null>(null);
  const [gameState, setGameState] = React.useState<GameState | null>(null);
  const [yourHand, setYourHand] = React.useState<Card[]>([]);
  const [yourPosition, setYourPosition] = React.useState<number | null>(null);
  const [isJoining, setIsJoining] = React.useState(false);
  const [isMuted, setIsMuted] = React.useState(false);
  const [toasts, setToasts] = React.useState<GameToast[]>([]);

  const playerId = React.useMemo(() => getOrCreatePlayerId(), []);

  // Toast Creator Helper
  const showToast = React.useCallback((message: string, type: "info" | "success" | "warning" = "info") => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Web Sockets Setup
  React.useEffect(() => {
    // Dynamic fallback: If running locally on a custom port (e.g., 5173 for default standalone Vite), 
    // connect explicitly to port 3000 where the Express Socket.io backend server runs.
    let socketUrl: string | undefined = undefined;
    if (typeof window !== "undefined") {
      const hostname = window.location.hostname;
      const port = window.location.port;
      if ((hostname === "localhost" || hostname === "127.0.0.1") && port !== "3000" && port !== "") {
        socketUrl = `http://${hostname}:3000`;
      }
    }

    const s = io(socketUrl, {
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1500,
    });

    s.on("connect", () => {
      console.log("Socket connected successfully");
      
      // Auto reconnect inside room if player was previously in a session
      const prevRoomId = sessionStorage.getItem("italy_active_room_id");
      const prevName = localStorage.getItem("italy_player_name");
      
      if (prevRoomId && prevName) {
        setIsJoining(true);
        s.emit("join_room", {
          roomId: prevRoomId,
          playerId,
          name: prevName,
          isReconnecting: true,
        });
      }
    });

    s.on("room_error", (errorMsg: string) => {
      setIsJoining(false);
      showToast(errorMsg, "warning");
      sessionStorage.removeItem("italy_active_room_id");
    });

    s.on("game_error", (errorMsg: string) => {
      showToast(errorMsg, "warning");
    });

    s.on("game_sync", (payload: { gameState: GameState; yourHand: Card[]; yourPosition: number | null }) => {
      setIsJoining(false);
      
      setGameState((prev) => {
        // Evaluate visual effects & audio cues based on state transition triggers
        if (payload.gameState.phase !== prev?.phase) {
          if (payload.gameState.phase === "PLAYING") {
            playSynthSound("trump", isMuted);
          } else if (payload.gameState.phase === "BIDDING") {
            playSynthSound("score", isMuted);
          } else if (payload.gameState.phase === "GAME_OVER") {
            const isMeWinner = payload.gameState.winnerTeam === (payload.yourPosition !== null && payload.yourPosition % 2 === 0 ? 1 : 2);
            playSynthSound(isMeWinner ? "win" : "lose", isMuted);
          }
        }
        
        // Trick play sounds triggered when cards count advances
        if (prev && payload.gameState.playedCards.length > prev.playedCards.length) {
          const lastPlayed = payload.gameState.playedCards[payload.gameState.playedCards.length - 1];
          const trumpSuit = payload.gameState.trumpSuit;
          const isTrump = trumpSuit && lastPlayed?.card?.suit === trumpSuit;
          
          if (isTrump) {
            // Check if there was already a trump card played earlier in the trick
            const prevPlayedCards = payload.gameState.playedCards.slice(0, -1);
            const hadTrumpOnTrick = prevPlayedCards.some(pc => trumpSuit && pc.card.suit === trumpSuit);
            if (hadTrumpOnTrick) {
              playSynthSound("over_trump", isMuted);
            } else {
              playSynthSound("trump_card", isMuted);
            }
          } else {
            playSynthSound("card", isMuted);
          }
        }
        
        // Notify player on their active turn
        if (prev && payload.gameState.currentTurnIdx !== prev.currentTurnIdx && payload.yourPosition !== null && payload.gameState.currentTurnIdx === payload.yourPosition) {
          if (payload.gameState.phase === "PLAYING" || payload.gameState.phase === "BIDDING" || payload.gameState.phase === "DECLARATION") {
            playSynthSound("bid", isMuted);
          }
        }

        return payload.gameState;
      });

      setYourHand(payload.yourHand);
      setYourPosition(payload.yourPosition);
      
      // Keep track of room ID
      sessionStorage.setItem("italy_active_room_id", payload.gameState.roomId);
    });

    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, [playerId, isMuted, showToast]);

  // Client events dispatch triggers
  const handleJoin = (name: string, roomId: string) => {
    if (!socket) return;
    setIsJoining(true);
    socket.emit("join_room", { roomId, playerId, name, isReconnecting: false });
  };

  const handleToggleReady = (isReady: boolean) => {
    if (!socket) return;
    socket.emit("ready_player", { isReady });
  };

  const handleAddBots = () => {
    if (!socket) return;
    socket.emit("add_bots");
  };

  const handleAddBotToPosition = (position: number) => {
    if (!socket) return;
    socket.emit("add_bot", { position });
  };

  const handleRemoveBot = (position: number) => {
    if (!socket) return;
    socket.emit("remove_bot", { position });
  };

  const handleSetPointsLimit = (pointsLimit: number) => {
    if (!socket) return;
    socket.emit("set_points_limit", { pointsLimit });
  };

  const handleForceStart = () => {
    if (!socket) return;
    socket.emit("start_game_force");
  };

  const handlePlaceBid = (bid: number | "PASS") => {
    if (!socket) return;
    socket.emit("place_bid", { bid });
  };

  const handleDeclareTrump = (suit: Card["suit"]) => {
    if (!socket) return;
    socket.emit("declare_trump", { suit });
  };

  const handlePlayCard = (card: Card) => {
    if (!socket) return;
    socket.emit("play_card", { card });
  };

  const handleNextRound = () => {
    if (!socket) return;
    socket.emit("next_round");
  };

  const handleRestart = () => {
    if (!socket) return;
    socket.emit("restart_game");
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleLeaveRoom = () => {
    sessionStorage.removeItem("italy_active_room_id");
    setGameState(null);
    setYourHand([]);
    setYourPosition(null);
    if (socket) {
      socket.disconnect();
      socket.connect(); // recreate clean socket
    }
  };

  // Check display phases
  const showBiddingOverlay = gameState && gameState.phase === "BIDDING";
  const showTrumpOverlay = gameState && gameState.phase === "DECLARATION";
  const showRoundEndOverlay = gameState && gameState.phase === "ROUND_END";
  const showGameOverOverlay = gameState && gameState.phase === "GAME_OVER";

  return (
    <>
      {/* Portrait Warning Screen Helper */}
      <div className="hidden portrait-warning bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 h-[100dvh] w-screen text-center z-50">
        <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mb-4 animate-pulse">
          <RefreshCw className="w-8 h-8 animate-spin" style={{ animationDuration: "3s" }} />
        </div>
        <h2 className="text-xl font-bold font-display uppercase tracking-wide">Rotate Device</h2>
        <p className="text-xs text-slate-400 mt-2 max-w-[280px] leading-relaxed">
          HELAL ITALY is optimized for horizontal viewports. Please turn your phone or tablet into landscape mode to experience the game felt table!
        </p>
      </div>

      {/* Main app content wrap */}
      <div className="app-content select-none h-[100dvh] w-screen overflow-hidden bg-[#0a1f1d] dot-matrix-bg relative flex flex-col">
        {gameState && gameState.phase !== "LOBBY" ? (
          /* Active Gameplay screen boundary */
          <div className="flex-1 flex flex-col h-full w-full justify-between overflow-hidden relative">
            
            <MainGameTable
              gameState={gameState}
              yourPosition={yourPosition}
              yourHand={yourHand}
              playerId={playerId}
              onPlayCard={handlePlayCard}
              onLeaveRoom={handleLeaveRoom}
              isMuted={isMuted}
              onToggleMute={() => setIsMuted(!isMuted)}
            />

            {/* Ingame Overlays conditional layout */}
            {showBiddingOverlay && (
              <BiddingModal
                gameState={gameState}
                yourPosition={yourPosition}
                yourHand={yourHand}
                onPlaceBid={handlePlaceBid}
              />
            )}

            {showTrumpOverlay && (
              <TrumpDeclarationModal
                gameState={gameState}
                yourPosition={yourPosition}
                yourHand={yourHand}
                onDeclareTrump={handleDeclareTrump}
              />
            )}

            {showRoundEndOverlay && (
              <RoundSummaryModal
                gameState={gameState}
                onNextRound={handleNextRound}
              />
            )}

            {showGameOverOverlay && (
              <GameOverModal
                gameState={gameState}
                onRestart={handleRestart}
              />
            )}
          </div>
        ) : (
          /* Landing page input forms */
          <LobbyView
            gameState={gameState}
            playerId={playerId}
            onJoin={handleJoin}
            onToggleReady={handleToggleReady}
            onAddBots={handleAddBots}
            onAddBotToPosition={handleAddBotToPosition}
            onRemoveBot={handleRemoveBot}
            onForceStart={handleForceStart}
            onSetPointsLimit={handleSetPointsLimit}
            isJoining={isJoining}
          />
        )}

        {/* Global Floating Toast Alert notifications */}
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none max-w-sm">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-xl p-3 border shadow-xl flex items-start gap-2.5 transition-all animate-slide-in ${
                t.type === "success"
                  ? "bg-emerald-950 border-emerald-800 text-emerald-300"
                  : t.type === "warning"
                  ? "bg-rose-950/90 border-rose-800 text-rose-300"
                  : "bg-slate-900 border-slate-800 text-slate-300"
              }`}
            >
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="flex-1 text-xs font-semibold leading-relaxed">
                {t.message}
              </div>
              <button
                onClick={() => dismissToast(t.id)}
                className="text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5 animate-pulse" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
