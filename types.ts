
export type BallType = 'cue' | 'solid' | 'stripe' | 'black';

export interface Vector2 {
  x: number;
  y: number;
}

export interface Ball {
  id: number;
  type: BallType;
  position: Vector2;
  velocity: Vector2;
  radius: number;
  number: number;
  color: string;
  isPotted: boolean;
}

export interface GameState {
  balls: Ball[];
  cueAngle: number;
  cuePower: number;
  isAiming: boolean;
  isMoving: boolean;
  isBallInHand: boolean;
  isBreak: boolean;
  firstBallHit: Ball | null;
  cushionHitDuringShot: boolean;
  ballsPottedThisTurn: Ball[];
  currentPlayer: 1 | 2;
  playerGroups: {
    1: 'solid' | 'stripe' | null;
    2: 'solid' | 'stripe' | null;
  };
  scores: [number, number];
  turnMessage: string;
  gameStatus: 'lobby' | 'playing' | 'gameOver' | 'spectating';
  turnTimer: number; // 10 to 0
}

export interface User {
  id: string;
  name: string;
  rank: string;
  winRate: string;
  avatar: string;
  isOnline: boolean;
  points: number;
  tier: 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Diamond';
}

export interface LeagueMember {
  position: number;
  name: string;
  points: number;
  wins: number;
  losses: number;
  trend: 'up' | 'down' | 'stable';
  isUser?: boolean;
}

export interface TournamentMatch {
  id: string;
  round: number;
  player1: string;
  player2: string;
  score1: number;
  score2: number;
  winner?: string;
  status: 'scheduled' | 'live' | 'completed';
  time?: string;
  canJoin?: boolean;
}

export interface League {
  id: string;
  name: string;
  creator: string;
  participants: string[];
  matches: TournamentMatch[];
  status: 'active' | 'finished';
}
