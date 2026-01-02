
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { GameState, Ball, League, TournamentMatch } from './types';
import PoolTable from './components/PoolTable';
import { BALL_COLORS, getInitialRack, TURN_TIME_LIMIT } from './constants';
import { getGameCommentary, getProTips } from './services/geminiService';
import { 
  Trophy, 
  Play, 
  Zap,
  Eye,
  ShieldCheck,
  Clock,
  ArrowRight,
  ChevronRight,
  LayoutGrid,
  Settings,
  Plus,
  LogIn,
  Share2,
  Users,
  Target,
  LogOut,
  Award,
  CircleDashed,
  CheckCircle2,
  Menu
} from 'lucide-react';

const INITIAL_STATE = (): GameState => ({
  balls: [
    { id: 0, type: 'cue', position: { x: 200, y: 200 }, velocity: { x: 0, y: 0 }, radius: 10, number: 0, color: BALL_COLORS[0], isPotted: false },
    ...getInitialRack()
  ],
  cueAngle: 0,
  cuePower: 0,
  isAiming: false,
  isMoving: false,
  isBallInHand: false,
  isBreak: true,
  firstBallHit: null,
  cushionHitDuringShot: false,
  ballsPottedThisTurn: [],
  currentPlayer: 1,
  playerGroups: { 1: null, 2: null },
  scores: [0, 0],
  turnMessage: "Open Table. Competitive Break.",
  gameStatus: 'lobby',
  turnTimer: TURN_TIME_LIMIT
});

const LivePreview = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    
    let frame = 0;
    const drawPreview = () => {
      frame++;
      ctx.clearRect(0, 0, 300, 150);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 300, 150);
      ctx.fillStyle = '#1e3a1f';
      ctx.fillRect(10, 10, 280, 130);
      
      ctx.fillStyle = '#000';
      [ {x: 10, y: 10}, {x: 150, y: 10}, {x: 290, y: 10}, {x: 10, y: 140}, {x: 150, y: 140}, {x: 290, y: 140} ].forEach(p => {
        ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI*2); ctx.fill();
      });

      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(80 + Math.sin(frame*0.05)*10, 75 + Math.cos(frame*0.05)*5, 4, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath(); ctx.arc(220, 75, 4, 0, Math.PI*2); ctx.fill();
      
      requestAnimationFrame(drawPreview);
    };
    const anim = requestAnimationFrame(drawPreview);
    return () => cancelAnimationFrame(anim);
  }, []);

  return (
    <div className="relative w-full aspect-video rounded-3xl overflow-hidden border border-white/5 bg-slate-950 mb-4 sm:mb-6">
       <canvas ref={canvasRef} width={300} height={150} className="w-full h-full object-cover opacity-50 blur-[1px]" />
       <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40">
          <div className="flex items-center gap-2 px-3 py-1 bg-cyan-500 rounded-full mb-2">
             <div className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
             <span className="text-[8px] font-black text-white uppercase tracking-widest">LIVE FEED</span>
          </div>
          <span className="text-[10px] font-orbitron font-bold text-white/40 tracking-widest uppercase">Simulating Arena</span>
       </div>
    </div>
  );
};

const BallIndicator: React.FC<{ ball: Ball; dim: boolean }> = ({ ball, dim }) => (
  <div
    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full relative flex items-center justify-center text-[8px] sm:text-[10px] font-bold shadow-2xl transition-all duration-700 ${
      dim ? 'opacity-10 scale-90 saturate-0 brightness-50' : 'opacity-100 scale-100'
    }`}
    style={{ backgroundColor: ball?.color || '#333' }}
  >
    {ball?.type === 'stripe' && <div className="absolute w-full h-1/2 bg-white/95 top-1/4 left-0" />}
    <div className="z-10 bg-white w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full flex items-center justify-center text-black">
      {ball?.number}
    </div>
  </div>
);

const PlayerStats: React.FC<{ playerNum: 1 | 2; gameState: GameState }> = ({ playerNum, gameState }) => {
  const group = gameState.playerGroups[playerNum];
  const isCurrent = gameState.currentPlayer === playerNum;
  const ballSet = group === 'solid' ? [1, 2, 3, 4, 5, 6, 7] : group === 'stripe' ? [9, 10, 11, 12, 13, 14, 15] : [];
  const balls = gameState.balls.filter((b) => ballSet.includes(b.number)).sort((a, b) => a.number - b.number);
  const eightBall = gameState.balls.find((b) => b.number === 8);
  
  return (
    <div
      className={`p-4 sm:p-8 rounded-[24px] sm:rounded-[48px] transition-all duration-700 neural-glass ${
        isCurrent
          ? 'ring-1 sm:ring-2 ring-cyan-500/50 scale-100 sm:scale-105 shadow-xl sm:shadow-[0_0_60px_rgba(6,182,212,0.15)]'
          : 'opacity-40 grayscale-[0.5]'
      }`}
    >
      <div className="flex justify-between items-start mb-3 sm:mb-6">
        <div>
          <h3
            className={`text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.4em] ${
              playerNum === 1 ? 'text-cyan-400' : 'text-purple-400'
            }`}
          >
            OP-{playerNum}
          </h3>
          <div className="text-3xl sm:text-5xl font-orbitron font-bold text-white mt-1 drop-shadow-lg">
            {gameState.scores[playerNum - 1]}
          </div>
        </div>
        {group && (
          <div className="px-2 py-0.5 bg-white/5 border border-white/10 rounded-lg text-[7px] sm:text-[9px] font-black text-slate-400 uppercase tracking-widest">
            {group}
          </div>
        )}
      </div>
      <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
        {balls.length > 0 ? (
          balls.map((b) => <BallIndicator key={b.id} ball={b} dim={b.isPotted} />)
        ) : (
          <div className="col-span-4 text-[7px] sm:text-[8px] text-slate-700 font-black uppercase py-1 tracking-widest">
            OPEN
          </div>
        )}
        {group && eightBall && <BallIndicator ball={eightBall} dim={gameState.scores[playerNum - 1] < 7} />}
      </div>
    </div>
  );
};

const ArenaView: React.FC<{
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  handleShotEnd: () => void;
  aiCommentary: string;
  proTip: string;
}> = ({
  gameState,
  setGameState,
  handleShotEnd,
  aiCommentary,
  proTip,
}) => (
  <div className="p-4 sm:p-16 flex flex-col items-center gap-6 sm:gap-16 animate-slide-up max-w-[1600px] mx-auto pb-32">
    <div className="w-full flex flex-col sm:flex-row justify-between items-center gap-4 sm:gap-12 px-4 sm:px-12">
      <div className="w-full sm:w-auto order-2 sm:order-1">
        <PlayerStats playerNum={1} gameState={gameState} />
      </div>
      <div className="text-center space-y-2 sm:space-y-4 max-w-md order-1 sm:order-2">
        <div className="inline-flex items-center gap-3 px-4 py-1.5 bg-slate-950/40 rounded-full border border-white/5 backdrop-blur-md">
          <div className={`w-1.5 h-1.5 rounded-full ${gameState.isMoving ? 'bg-yellow-500 animate-pulse' : 'bg-green-500'}`} />
          <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.4em] text-slate-400">
            {gameState.isMoving ? 'SIMULATING' : `PLAYER ${gameState.currentPlayer} TURN`}
          </span>
        </div>
        <div className="text-xl sm:text-3xl font-orbitron font-black text-white tracking-tighter uppercase drop-shadow-2xl px-4">
          {gameState.turnMessage}
        </div>
      </div>
      <div className="w-full sm:w-auto order-3">
        <PlayerStats playerNum={2} gameState={gameState} />
      </div>
    </div>

    <div className="flex flex-col lg:flex-row gap-6 sm:gap-16 items-start w-full">
      {/* Mobile Stats & AI Commentary (Top on mobile) */}
      <div className="w-full lg:w-80 flex flex-col sm:flex-row lg:flex-col gap-4 sm:gap-8 lg:sticky lg:top-0">
        <div className="flex-1 neural-glass p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border-l-4 border-l-cyan-500 space-y-4 sm:space-y-6">
          <div className="flex items-center gap-3 sm:gap-4 text-cyan-400">
            <ShieldCheck size={16} className="sm:w-[18px]" />
            <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest">NEURAL COMMENTARY</span>
          </div>
          <p className="text-xs sm:text-sm font-medium leading-relaxed italic text-slate-300">"{aiCommentary}"</p>
        </div>
        <div className="flex-1 neural-glass p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] border-l-4 border-l-purple-500 space-y-4 sm:space-y-6">
          <div className="flex items-center gap-3 sm:gap-4 text-purple-400">
            <Award size={16} className="sm:w-[18px]" />
            <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-widest">PRO INSIGHT</span>
          </div>
          <p className="text-[10px] sm:text-sm font-bold text-slate-200 uppercase tracking-tight leading-tight">{proTip}</p>
        </div>
      </div>

      <div className="w-full flex justify-center overflow-x-hidden">
        <PoolTable gameState={gameState} setGameState={setGameState} onShotEnd={handleShotEnd} />
      </div>

      <div className="w-full lg:w-80 space-y-4 sm:space-y-8 lg:sticky lg:top-0">
        <div className="neural-glass p-6 sm:p-10 rounded-[32px] sm:rounded-[48px] space-y-6 sm:space-y-8">
          <div className="space-y-3 sm:space-y-4">
            <div className="flex justify-between text-[8px] sm:text-[9px] font-black text-slate-600 uppercase tracking-widest">
              <span>SHOT POWER</span>
              <span>{Math.round((gameState.cuePower / 35) * 100)}%</span>
            </div>
            <div className="h-2 bg-slate-900 rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 rounded-full transition-all duration-100"
                style={{ width: `${(gameState.cuePower / 35) * 100}%` }}
              />
            </div>
          </div>
          <div className="space-y-3 sm:space-y-4">
            <div className="flex justify-between text-[8px] sm:text-[9px] font-black text-slate-600 uppercase tracking-widest">
              <span>TURN TIMER</span>
              <span className={gameState.turnTimer < 4 ? 'text-red-500 animate-pulse' : 'text-slate-300'}>
                {gameState.turnTimer}S
              </span>
            </div>
            <div className="h-2 bg-slate-900 rounded-full overflow-hidden p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-1000 ${
                  gameState.turnTimer < 4 ? 'bg-red-500' : 'bg-cyan-500'
                }`}
                style={{ width: `${(gameState.turnTimer / 10) * 100}%` }}
              />
            </div>
          </div>
        </div>
        <button
          onClick={() => setGameState((prev) => ({ ...prev, gameStatus: 'lobby' }))}
          className="w-full py-4 sm:py-8 neural-glass rounded-[24px] sm:rounded-[40px] flex items-center justify-center gap-4 sm:gap-6 text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.4em] text-red-400 hover:bg-red-500/10 transition-all border border-red-500/10"
        >
          <LogOut size={16} className="sm:w-[20px]" /> FORFEIT SESSION
        </button>
      </div>
    </div>
  </div>
);

const LeaguesView: React.FC<{
  activeLeague: League | null;
  createLeague: () => void;
  joinId: string;
  setJoinId: (val: string) => void;
  joinLeague: () => void;
  copyLeagueId: () => void;
  showToast: boolean;
  setActiveLeague: (l: League | null) => void;
  setActiveTab: (t: 'arena' | 'leagues') => void;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
}> = ({
  activeLeague,
  createLeague,
  joinId,
  setJoinId,
  joinLeague,
  copyLeagueId,
  showToast,
  setActiveLeague,
  setActiveTab,
  setGameState,
}) => (
  <div className="p-4 sm:p-16 max-w-7xl mx-auto animate-slide-up space-y-6 sm:space-y-12">
    {!activeLeague ? (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-10">
        <div
          onClick={createLeague}
          className="neural-glass p-10 sm:p-20 rounded-[40px] sm:rounded-[72px] cursor-pointer group hover:ring-2 hover:ring-cyan-500/30 transition-all flex flex-col items-center text-center gap-4 sm:gap-8"
        >
          <div className="w-16 h-16 sm:w-24 sm:h-24 bg-cyan-500/20 rounded-2xl sm:rounded-[32px] flex items-center justify-center ring-1 ring-cyan-500/40 group-hover:scale-110 transition-transform">
            <Plus size={32} className="sm:w-[48px] text-cyan-400" />
          </div>
          <div>
            <h3 className="text-xl sm:text-4xl font-orbitron font-bold text-white mb-2 sm:mb-4">CREATE LEAGUE</h3>
            <p className="text-slate-400 text-xs sm:text-lg px-4">Start a new elite competitive protocol.</p>
          </div>
        </div>
        <div className="neural-glass p-10 sm:p-20 rounded-[40px] sm:rounded-[72px] flex flex-col items-center text-center gap-4 sm:gap-8">
          <div className="w-16 h-16 sm:w-24 sm:h-24 bg-purple-500/20 rounded-2xl sm:rounded-[32px] flex items-center justify-center ring-1 ring-purple-500/40">
            <LogIn size={28} className="sm:w-[40px] text-purple-400" />
          </div>
          <div className="w-full space-y-4 sm:space-y-6">
            <h3 className="text-xl sm:text-4xl font-orbitron font-bold text-white">JOIN LEAGUE</h3>
            <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 px-4">
              <input
                type="text"
                value={joinId}
                onChange={(e) => setJoinId(e.target.value.toUpperCase())}
                placeholder="LEAGUE ID"
                className="flex-1 bg-slate-950 border border-white/10 rounded-xl sm:rounded-2xl px-4 py-3 sm:px-6 sm:py-4 font-orbitron text-white text-center tracking-widest focus:ring-1 focus:ring-purple-500 outline-none text-xs sm:text-base"
              />
              <button
                onClick={joinLeague}
                className="px-6 py-3 sm:px-8 sm:py-4 bg-purple-500 text-white font-black text-[10px] sm:text-xs rounded-xl sm:rounded-2xl hover:bg-purple-600 transition-all uppercase"
              >
                JOIN
              </button>
            </div>
          </div>
        </div>
      </div>
    ) : (
      <div className="space-y-6 sm:space-y-12 animate-slide-up pb-32">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 sm:gap-0 px-2">
          <div className="space-y-2">
            <div className="flex items-center gap-3 sm:gap-4 text-cyan-400">
              <ShieldCheck size={14} className="sm:w-[16px]" />
              <span className="text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.5em]">
                SYSTEM ACTIVE: {activeLeague.id}
              </span>
            </div>
            <h1 className="text-3xl sm:text-6xl font-orbitron font-black text-white tracking-tighter uppercase leading-tight">
              {activeLeague.name}
            </h1>
          </div>
          <div className="flex w-full sm:w-auto gap-2 sm:gap-6">
            <button
              onClick={copyLeagueId}
              className="flex-1 sm:flex-none px-4 sm:px-8 py-3 sm:py-4 bg-white/5 border border-white/10 rounded-xl sm:rounded-3xl flex items-center justify-center gap-3 sm:gap-4 text-[8px] sm:text-[10px] font-black text-slate-400 hover:text-white transition-all uppercase tracking-widest relative overflow-hidden"
            >
              <Share2 size={14} className="sm:w-[16px]" /> SHARE
              {showToast && (
                <div className="absolute inset-0 bg-green-500 flex items-center justify-center animate-slide-up">
                  <CheckCircle2 size={14} className="mr-2" /> COPIED
                </div>
              )}
            </button>
            <button
              onClick={() => setActiveLeague(null)}
              className="flex-1 sm:flex-none px-4 sm:px-8 py-3 sm:py-4 bg-red-500/10 border border-red-500/20 rounded-xl sm:rounded-3xl text-[8px] sm:text-[10px] font-black text-red-500 hover:bg-red-500 hover:text-white transition-all uppercase tracking-widest"
            >
              EXIT
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-12">
          <div className="col-span-1 space-y-4 sm:space-y-8">
            <div className="flex justify-between items-center px-2">
              <h3 className="text-[9px] sm:text-[11px] font-black text-slate-600 uppercase tracking-[0.2em] sm:tracking-[0.4em] flex items-center gap-2 sm:gap-4">
                <Users size={14} className="sm:w-[16px]" /> OPERATIVES
              </h3>
              <span className="text-[7px] sm:text-[9px] font-black text-slate-800 uppercase tracking-widest">
                {activeLeague.participants.length} / 8 SLOTS
              </span>
            </div>
            <div className="space-y-2 sm:space-y-4 px-1 sm:px-0">
              {activeLeague.participants.map((p, i) => (
                <div
                  key={p + i}
                  className="neural-glass p-4 sm:p-6 rounded-2xl sm:rounded-[32px] flex items-center justify-between border-l-4 border-l-cyan-500 bg-cyan-500/5"
                >
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-full bg-slate-900 border border-white/5 flex items-center justify-center font-orbitron text-[10px] sm:text-xs font-bold text-cyan-500">
                      {i + 1}
                    </div>
                    <span className={`text-xs sm:text-sm font-bold ${p === 'YOU' ? 'text-white' : 'text-slate-200'}`}>{p}</span>
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <div className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-green-500" />
                    <span className="text-[7px] sm:text-[8px] font-black text-slate-600 uppercase">ONLINE</span>
                  </div>
                </div>
              ))}
              {Array.from({ length: 8 - activeLeague.participants.length }).map((_, i) => (
                <div
                  key={`empty-${i}`}
                  className="neural-glass p-4 sm:p-6 rounded-2xl sm:rounded-[32px] flex items-center justify-between border-l-4 border-l-slate-900 opacity-20 border-dashed border-white/5"
                >
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-full bg-slate-950/40 border border-white/5 flex items-center justify-center font-orbitron text-[10px] sm:text-xs font-bold text-slate-800">
                      {activeLeague.participants.length + i + 1}
                    </div>
                    <span className="text-[10px] sm:text-sm font-bold text-slate-800 italic uppercase tracking-widest">
                      Available
                    </span>
                  </div>
                  <CircleDashed size={12} className="text-slate-900 animate-spin-slow sm:w-[14px]" />
                </div>
              ))}
            </div>
          </div>

          <div className="col-span-1 lg:col-span-2 space-y-4 sm:space-y-8">
            <h3 className="text-[9px] sm:text-[11px] font-black text-slate-600 uppercase tracking-[0.2em] sm:tracking-[0.4em] flex items-center gap-2 sm:gap-4 px-2">
              <Target size={14} className="sm:w-[16px]" /> PROTOCOLS
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-8 px-1 sm:px-0">
              {activeLeague.matches.map((m) => (
                <div
                  key={m.id}
                  className={`neural-glass p-5 sm:p-8 rounded-[32px] sm:rounded-[48px] border-l-4 transition-all hover:scale-[1.01] ${
                    m.status === 'live' ? 'border-l-cyan-500' : 'border-l-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-center mb-4 sm:mb-6">
                    <span className="text-[7px] sm:text-[9px] font-black text-slate-700 uppercase tracking-widest">
                      R{m.round} SESSION
                    </span>
                    {m.status === 'live' && (
                      <div className="flex items-center gap-1.5 text-cyan-400 animate-pulse">
                        <div className="w-1 h-1 rounded-full bg-cyan-400" />
                        <span className="text-[7px] sm:text-[8px] font-black uppercase tracking-widest">LIVE</span>
                      </div>
                    )}
                    {m.status === 'scheduled' && (
                      <span className="text-[7px] sm:text-[8px] font-black text-slate-500 uppercase tracking-widest">
                        {m.time}
                      </span>
                    )}
                  </div>

                  {(m.status === 'live' || !m.canJoin) && <LivePreview />}

                  <div className="flex items-center justify-between gap-2 sm:gap-4 mb-6 sm:mb-8">
                    <div className="flex-1 text-center font-bold text-white text-[10px] sm:text-sm truncate">{m.player1}</div>
                    <div className="px-3 py-1 sm:px-4 sm:py-2 bg-slate-950 rounded-lg sm:rounded-xl text-[10px] sm:text-xs font-orbitron font-bold text-slate-500 whitespace-nowrap">
                      {m.score1} - {m.score2}
                    </div>
                    <div className="flex-1 text-center font-bold text-white text-[10px] sm:text-sm truncate">{m.player2}</div>
                  </div>
                  <div className="flex gap-2 sm:gap-4">
                    {m.player1 === 'YOU' || m.player2 === 'YOU' ? (
                      <button
                        onClick={() => {
                          setActiveTab('arena');
                          setGameState({ ...INITIAL_STATE(), gameStatus: 'playing' });
                        }}
                        className="flex-1 py-3 sm:py-4 bg-cyan-500 text-white rounded-xl sm:rounded-2xl text-[8px] sm:text-[9px] font-black uppercase tracking-widest hover:bg-cyan-600 transition-all shadow-lg"
                      >
                        PLAY MATCH
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          setActiveTab('arena');
                          setGameState({ ...INITIAL_STATE(), gameStatus: 'spectating' });
                        }}
                        className="flex-1 py-3 sm:py-4 bg-white/5 border border-white/10 text-slate-400 rounded-xl sm:rounded-2xl text-[8px] sm:text-[9px] font-black uppercase tracking-widest hover:bg-white/10 transition-all"
                      >
                        <Eye size={12} className="inline mr-1 sm:mr-2" /> SPECTATE
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    )}
  </div>
);

const LobbyView: React.FC<{ setGameState: React.Dispatch<React.SetStateAction<GameState>> }> = ({ setGameState }) => (
  <div className="p-4 sm:p-16 max-w-7xl mx-auto animate-slide-up flex-1 flex items-center justify-center h-full">
    <div
      onClick={() => setGameState({ ...INITIAL_STATE(), gameStatus: 'playing' })}
      className="relative w-full max-w-[800px] aspect-[16/10] sm:h-[480px] neural-glass rounded-[40px] sm:rounded-[72px] p-8 sm:p-24 flex flex-col justify-between cursor-pointer group hover:ring-2 hover:ring-cyan-500/30 transition-all shadow-3xl overflow-hidden border border-white/5"
    >
      <div className="absolute right-[-10%] top-[-10%] w-[50%] h-[50%] bg-cyan-500/10 blur-[80px] sm:blur-[180px] group-hover:bg-cyan-500/20 transition-all duration-1000" />
      <div>
        <div className="w-12 h-12 sm:w-20 sm:h-20 bg-cyan-500/20 rounded-xl sm:rounded-[32px] flex items-center justify-center mb-6 sm:mb-10 ring-1 ring-cyan-500/40 group-hover:scale-110 group-hover:rotate-6 transition-all duration-700">
          <Play size={24} className="sm:w-[36px] text-cyan-400 fill-cyan-400" />
        </div>
        <h3 className="text-4xl sm:text-8xl font-orbitron font-bold text-white mb-4 sm:mb-8 tracking-tighter">ENTER ARENA</h3>
        <p className="text-slate-400 max-w-xl leading-snug sm:leading-relaxed text-sm sm:text-2xl font-medium opacity-80">
          WPA Global Standards. Neural-enhanced coaching. Adaptive matchmaking active.
        </p>
      </div>
      <div className="flex items-center gap-3 sm:gap-6 text-cyan-400 font-black uppercase tracking-[0.2em] sm:tracking-[0.5em] text-[8px] sm:text-sm group-hover:translate-x-4 transition-transform">
        INITIALIZE PROTOCOL <ArrowRight size={16} className="sm:w-[24px]" />
      </div>
    </div>
  </div>
);

const NavItem: React.FC<{
  id: string;
  icon: React.ElementType;
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({
  id,
  icon: Icon,
  label,
  isActive,
  onClick,
}) => {
  return (
    <button
      onClick={onClick}
      className={`flex-1 sm:w-full flex flex-col sm:flex-row items-center justify-center sm:justify-start gap-1 sm:gap-6 px-4 py-3 sm:py-5 rounded-2xl sm:rounded-[28px] transition-all group ${
        isActive ? 'neural-glass text-cyan-400 ring-1 ring-white/10' : 'text-slate-600 hover:text-slate-300 hover:bg-white/5'
      }`}
    >
      <Icon size={20} className={`sm:w-[22px] ${isActive ? 'text-cyan-400' : 'group-hover:text-white'}`} />
      <span className="text-[7px] sm:text-[10px] font-black uppercase tracking-[0.1em] sm:tracking-[0.4em]">{label}</span>
    </button>
  );
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(INITIAL_STATE());
  const [aiCommentary, setAiCommentary] = useState<string>("Neural system online. Protocols active.");
  const [proTip, setProTip] = useState<string>("");
  const [activeTab, setActiveTab] = useState<'arena' | 'leagues'>('arena');
  const [activeLeague, setActiveLeague] = useState<League | null>(null);
  const [joinId, setJoinId] = useState("");
  const [showToast, setShowToast] = useState(false);

  useEffect(() => {
    let timer: any;
    if (gameState.gameStatus === 'playing' && !gameState.isMoving && !gameState.isBallInHand) {
      timer = setInterval(() => {
        setGameState(prev => {
          if (prev.turnTimer <= 0) {
            handleShotEnd(true);
            return { ...prev, turnMessage: `TIMEOUT FOUL!` };
          }
          return { ...prev, turnTimer: prev.turnTimer - 1 };
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [gameState.gameStatus, gameState.isMoving, gameState.isBallInHand]);



  const handleShotEnd = useCallback(async (isTimeout = false) => {
    let nextMessageForAi = "";
    let finalScoresForAi: [number, number] = [gameState.scores[0], gameState.scores[1]];

    setGameState(prev => {
      let nextPlayer: 1 | 2 = prev.currentPlayer === 1 ? 2 : 1;
      let nextMessage = "";
      let isFoul = false;
      let newGroups = { ...prev.playerGroups };
      let newScores: [number, number] = [prev.scores[0], prev.scores[1]];
      let ballInHand = false;
      let status = prev.gameStatus;

      const cuePotted = prev.ballsPottedThisTurn.some(b => b.id === 0);
      if (cuePotted || isTimeout) {
        isFoul = true;
        ballInHand = true;
        nextMessage = cuePotted ? "Foul: Scratch!" : "Foul: Timer Expired!";
      }

      const blackPotted = prev.ballsPottedThisTurn.some(b => b.id === 8);
      if (blackPotted) {
        const playerCleared = prev.scores[prev.currentPlayer - 1] === 7;
        status = 'gameOver';
        if (playerCleared && !isFoul) {
          nextMessage = `Match Point! Player ${prev.currentPlayer} Wins.`;
        } else {
          nextMessage = `Illegal 8-Ball! Player ${nextPlayer} Wins.`;
        }
        nextMessageForAi = nextMessage;
        finalScoresForAi = newScores;
        return { ...prev, gameStatus: status, turnMessage: nextMessage, isMoving: false };
      }

      if (!prev.isBreak && !isFoul) {
        const myGroup = prev.playerGroups[prev.currentPlayer];
        if (!prev.firstBallHit) {
          isFoul = true;
          ballInHand = true;
          nextMessage = "Foul: No contact!";
        } else if (myGroup && prev.firstBallHit.type !== myGroup) {
          isFoul = true;
          ballInHand = true;
          nextMessage = "Foul: Wrong group contact!";
        } else if (!prev.cushionHitDuringShot && prev.ballsPottedThisTurn.length === 0) {
          isFoul = true;
          ballInHand = true;
          nextMessage = "Foul: No rail contact!";
        }
      }

      const validGroupPots = prev.ballsPottedThisTurn.filter(b => b.type !== 'cue' && b.type !== 'black');
      if (!isFoul && !newGroups[1] && validGroupPots.length > 0 && !prev.isBreak) {
        const firstPot = validGroupPots[0];
        newGroups[prev.currentPlayer] = firstPot.type as 'solid' | 'stripe';
        newGroups[nextPlayer] = firstPot.type === 'solid' ? 'stripe' : 'solid';
        nextMessage = `Groups Assigned: ${newGroups[prev.currentPlayer]}s`;
      }

      prev.ballsPottedThisTurn.forEach(b => {
        if (b.type === 'solid' || b.type === 'stripe') {
          if (newGroups[1] === b.type) newScores[0]++;
          if (newGroups[2] === b.type) newScores[1]++;
        }
      });

      let continuesTurn = false;
      if (!isFoul && validGroupPots.length > 0) {
        const myAssignedGroup = newGroups[prev.currentPlayer];
        if (myAssignedGroup && validGroupPots.some(b => b.type === myAssignedGroup)) {
          continuesTurn = true;
        } else if (!myAssignedGroup) { 
          continuesTurn = true;
        }
      }

      const activePlayer: 1 | 2 = continuesTurn ? prev.currentPlayer : nextPlayer;
      if (!nextMessage) nextMessage = continuesTurn ? "Stay on the table." : `Player ${activePlayer} to shoot.`;

      nextMessageForAi = nextMessage;
      finalScoresForAi = newScores;

      return {
        ...prev,
        currentPlayer: activePlayer,
        isBreak: false,
        playerGroups: newGroups,
        scores: newScores,
        turnMessage: nextMessage,
        isBallInHand: ballInHand,
        turnTimer: TURN_TIME_LIMIT,
        isMoving: false,
        ballsPottedThisTurn: [],
        firstBallHit: null,
        cushionHitDuringShot: false
      };
    });

    const commentary = await getGameCommentary(nextMessageForAi || "Shot concluded.", finalScoresForAi);
    setAiCommentary(commentary);
    const tip = await getProTips(gameState.balls.filter(b => !b.isPotted).length);
    setProTip(tip || "Maintain bridge stability.");
  }, [gameState.balls, gameState.scores]);

  const createLeague = () => {
    const id = `NEON-${Math.floor(1000 + Math.random() * 9000)}`;
    const newLeague: League = {
      id,
      name: "NEON ELITE CHALLENGE",
      creator: "YOU",
      participants: ["YOU"],
      status: 'active',
      matches: [
        { id: 'm1', round: 1, player1: 'YOU', player2: 'WAITING...', score1: 0, score2: 0, status: 'scheduled', time: 'TBD', canJoin: false },
        { id: 'm2', round: 1, player1: 'WAITING...', player2: 'WAITING...', score1: 0, score2: 0, status: 'scheduled' }
      ]
    };
    setActiveLeague(newLeague);
  };

  const joinLeague = () => {
    if (!joinId) return;
    const joinedLeague: League = {
      id: joinId,
      name: "GLOBAL CIRCUIT",
      creator: "NeonPhantom",
      participants: ["NeonPhantom", "Vector_Prime", "GhostStroke", "SlateRunner", "YOU"],
      status: 'active',
      matches: [
        { id: 'm1', round: 1, player1: 'SlateRunner', player2: 'YOU', score1: 0, score2: 0, status: 'scheduled', time: '14:30', canJoin: true },
        { id: 'm2', round: 1, player1: 'NeonPhantom', player2: 'Vector_Prime', score1: 4, score2: 2, status: 'live' }
      ]
    };
    setActiveLeague(joinedLeague);
  };

  const copyLeagueId = () => {
    if (activeLeague) {
      navigator.clipboard.writeText(activeLeague.id);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    }
  };




  return (
    <div className="flex flex-col sm:flex-row h-screen bg-[#020617] text-slate-200 font-inter select-none overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden sm:flex w-28 lg:w-80 bg-[#020617] border-r border-white/5 flex-col p-10 gap-16 z-50">
        <div className="flex items-center gap-5">
          <div className="w-14 h-14 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-[24px] flex items-center justify-center shadow-[0_0_50px_rgba(6,182,212,0.3)] hover:scale-110 transition-transform cursor-pointer">
            <Zap size={28} className="text-white fill-white" />
          </div>
          <span className="hidden lg:block font-orbitron font-black text-2xl tracking-tight">NEON<span className="text-cyan-400">POOL</span></span>
        </div>
        <nav className="flex-1 space-y-4">
          <NavItem
            id="arena"
            icon={LayoutGrid}
            label="Arena"
            isActive={activeTab === 'arena'}
            onClick={() => {
              setActiveTab('arena');
              setGameState((prev) => ({ ...prev, gameStatus: 'lobby' }));
            }}
          />
          <NavItem
            id="leagues"
            icon={Trophy}
            label="Leagues"
            isActive={activeTab === 'leagues'}
            onClick={() => {
              setActiveTab('leagues');
              setGameState((prev) => ({ ...prev, gameStatus: 'lobby' }));
            }}
          />
        </nav>
        <button className="flex items-center gap-6 px-6 py-5 text-slate-800 hover:text-cyan-400 transition-colors mt-auto">
          <Settings size={22} /><span className="hidden lg:block font-black text-[10px] uppercase tracking-[0.4em]">Settings</span>
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col relative bg-gradient-to-tr from-[#020617] to-[#0f172a] overflow-hidden">
        {/* Header (Top Nav) */}
        <header className="h-16 sm:h-24 border-b border-white/5 flex items-center justify-between px-6 sm:px-14 bg-slate-950/40 backdrop-blur-3xl z-40">
          <div className="flex items-center gap-3 sm:gap-5 text-[7px] sm:text-[10px] font-black uppercase tracking-[0.2em] sm:tracking-[0.5em] text-slate-600">
            <span className="hidden sm:inline">CORE PROTOCOL</span> <ChevronRight size={14} className="hidden sm:inline text-slate-800" /> <span className="text-white uppercase">{activeTab}</span>
          </div>
          <div className="flex items-center gap-4 sm:gap-10">
             <div className="text-[8px] sm:text-xs font-bold text-slate-600 flex items-center gap-2 sm:gap-4"><Clock size={14} className="sm:w-[16px]" /> <span className="text-white font-orbitron tracking-widest uppercase">21:42 UTC</span></div>
             <div className="w-8 h-8 sm:w-12 sm:h-12 rounded-lg sm:rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center cursor-pointer hover:bg-slate-800 transition-all hover:scale-105 active:scale-95"><ShieldCheck size={16} className="sm:w-[20px] text-cyan-500" /></div>
          </div>
        </header>

        {/* Dynamic Viewport */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {gameState.gameStatus === 'playing' || gameState.gameStatus === 'spectating' ? (
            <ArenaView
              gameState={gameState}
              setGameState={setGameState}
              handleShotEnd={handleShotEnd}
              aiCommentary={aiCommentary}
              proTip={proTip}
            />
          ) : (
            <>
              {activeTab === 'arena' && <LobbyView setGameState={setGameState} />}
              {activeTab === 'leagues' && (
                <LeaguesView
                  activeLeague={activeLeague}
                  createLeague={createLeague}
                  joinId={joinId}
                  setJoinId={setJoinId}
                  joinLeague={joinLeague}
                  copyLeagueId={copyLeagueId}
                  showToast={showToast}
                  setActiveLeague={setActiveLeague}
                  setActiveTab={setActiveTab}
                  setGameState={setGameState}
                />
              )}
            </>
          )}
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="sm:hidden h-20 bg-slate-950/80 backdrop-blur-3xl border-t border-white/5 flex items-center justify-around px-4 pb-2 z-50">
          <NavItem
            id="arena"
            icon={LayoutGrid}
            label="Arena"
            isActive={activeTab === 'arena'}
            onClick={() => {
              setActiveTab('arena');
              setGameState((prev) => ({ ...prev, gameStatus: 'lobby' }));
            }}
          />
          <NavItem
            id="leagues"
            icon={Trophy}
            label="Leagues"
            isActive={activeTab === 'leagues'}
            onClick={() => {
              setActiveTab('leagues');
              setGameState((prev) => ({ ...prev, gameStatus: 'lobby' }));
            }}
          />
          <button className="flex-1 flex flex-col items-center justify-center gap-1 text-slate-700 px-4 py-3">
            <Settings size={20} />
            <span className="text-[7px] font-black uppercase tracking-[0.1em]">Menu</span>
          </button>
        </nav>
      </main>
    </div>
  );
};

export default App;
