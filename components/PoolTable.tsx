
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Ball, Vector2, GameState } from '../types';
import { 
  TABLE_WIDTH, 
  TABLE_HEIGHT, 
  BALL_RADIUS, 
  FRICTION, 
  POCKET_RADIUS, 
  POCKET_POSITIONS, 
  MAX_POWER,
  TABLE_FELT_COLOR,
  CUE_PLAYER_1,
  CUE_PLAYER_2,
  TURN_TIME_LIMIT
} from '../constants';

interface PoolTableProps {
  onShotEnd: () => void;
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
}

const PoolTable: React.FC<PoolTableProps> = ({ onShotEnd, gameState, setGameState }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(0);
  const [mousePos, setMousePos] = useState<Vector2>({ x: 0, y: 0 });
  const [scale, setScale] = useState(1);
  const isAimingRef = useRef(false);
  const feltPatternRef = useRef<CanvasPattern | null>(null);

  // Responsive Scaling Logic
  useEffect(() => {
    const handleResize = () => {
      if (!containerRef.current || !containerRef.current.parentElement) return;
      const parentWidth = containerRef.current.parentElement.clientWidth;
      const isMobile = window.innerWidth < 640;
      const tableOverhead = isMobile ? 32 : 144;
      
      const availableWidth = Math.max(parentWidth - tableOverhead, 100);
      const newScale = Math.min(availableWidth / TABLE_WIDTH, 1);
      setScale(newScale); 
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Initialize Felt Texture
  useEffect(() => {
    const patternCanvas = document.createElement('canvas');
    patternCanvas.width = 100;
    patternCanvas.height = 100;
    const pctx = patternCanvas.getContext('2d');
    if (pctx) {
      pctx.fillStyle = TABLE_FELT_COLOR;
      pctx.fillRect(0, 0, 100, 100);
      for (let i = 0; i < 4000; i++) {
        const x = Math.random() * 100;
        const y = Math.random() * 100;
        const size = Math.random() * 1.5;
        pctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`;
        pctx.fillRect(x, y, size, size);
      }
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        feltPatternRef.current = ctx.createPattern(patternCanvas, 'repeat');
      }
    }
  }, []);

  useEffect(() => {
    isAimingRef.current = gameState.isAiming;
  }, [gameState.isAiming]);

  // Trigger onShotEnd when movement stops
  const wasMovingRef = useRef(false);
  useEffect(() => {
    if (gameState.isMoving) {
      wasMovingRef.current = true;
    } else if (wasMovingRef.current && !gameState.isAiming) {
      wasMovingRef.current = false;
      onShotEnd();
    }
  }, [gameState.isMoving, gameState.isAiming, onShotEnd]);

  const updatePhysics = useCallback(() => {
    setGameState(prev => {
      if (!prev.isMoving) return prev;

      let stillMoving = false;
      let cushionHit = false;
      let firstBallContact: Ball | null = null;
      
      const newBalls = prev.balls.map(b => ({ ...b, position: { ...b.position }, velocity: { ...b.velocity } }));

      newBalls.forEach(ball => {
        if (ball.isPotted) return;

        ball.position.x += ball.velocity.x;
        ball.position.y += ball.velocity.y;
        ball.velocity.x *= FRICTION;
        ball.velocity.y *= FRICTION;

        if (Math.abs(ball.velocity.x) < 0.1) ball.velocity.x = 0;
        if (Math.abs(ball.velocity.y) < 0.1) ball.velocity.y = 0;

        if (ball.velocity.x !== 0 || ball.velocity.y !== 0) stillMoving = true;

        if (ball.position.x - ball.radius < 0 || ball.position.x + ball.radius > TABLE_WIDTH) {
          ball.velocity.x *= -0.8;
          ball.position.x = ball.position.x - ball.radius < 0 ? ball.radius : TABLE_WIDTH - ball.radius;
          cushionHit = true;
        }
        if (ball.position.y - ball.radius < 0 || ball.position.y + ball.radius > TABLE_HEIGHT) {
          ball.velocity.y *= -0.8;
          ball.position.y = ball.position.y - ball.radius < 0 ? ball.radius : TABLE_HEIGHT - ball.radius;
          cushionHit = true;
        }
      });

      for (let i = 0; i < newBalls.length; i++) {
        for (let j = i + 1; j < newBalls.length; j++) {
          const b1 = newBalls[i];
          const b2 = newBalls[j];
          if (b1.isPotted || b2.isPotted) continue;

          const dx = b2.position.x - b1.position.x;
          const dy = b2.position.y - b1.position.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const minDist = b1.radius + b2.radius;

          if (dist < minDist) {
            if (!prev.firstBallHit) {
              if (b1.id === 0) firstBallContact = b2;
              else if (b2.id === 0) firstBallContact = b1;
            }

            const angle = Math.atan2(dy, dx);
            const sin = Math.sin(angle);
            const cos = Math.cos(angle);

            const vx1 = b1.velocity.x * cos + b1.velocity.y * sin;
            const vy1 = b1.velocity.y * cos - b1.velocity.x * sin;
            const vx2 = b2.velocity.x * cos + b2.velocity.y * sin;
            const vy2 = b2.velocity.y * cos - b2.velocity.x * sin;

            const overlap = (minDist - dist) / 2;
            b1.position.x -= overlap * cos;
            b1.position.y -= overlap * sin;
            b2.position.x += overlap * cos;
            b2.position.y += overlap * sin;

            b1.velocity.x = vx2 * cos - vy1 * sin;
            b1.velocity.y = vy1 * cos + vx2 * sin;
            b2.velocity.x = vx1 * cos - vy2 * sin;
            b2.velocity.y = vy2 * cos + vx1 * sin;

            stillMoving = true;
          }
        }
      }

      const pottedBalls: Ball[] = [];
      newBalls.forEach(ball => {
        if (ball.isPotted) return;
        POCKET_POSITIONS.forEach(pocket => {
          const dx = ball.position.x - pocket.x;
          const dy = ball.position.y - pocket.y;
          if (Math.sqrt(dx * dx + dy * dy) < POCKET_RADIUS) {
            ball.isPotted = true;
            ball.velocity = { x: 0, y: 0 };
            pottedBalls.push(ball);
          }
        });
      });

      if (!stillMoving && prev.isMoving) {
        // Motion stopped - onShotEnd will be triggered by useEffect
      }

      return { 
        ...prev, 
        balls: newBalls, 
        isMoving: stillMoving,
        cushionHitDuringShot: prev.cushionHitDuringShot || cushionHit,
        firstBallHit: prev.firstBallHit || firstBallContact,
        ballsPottedThisTurn: [...prev.ballsPottedThisTurn, ...pottedBalls]
      };
    });
  }, [setGameState]);

  const drawBall = (ctx: CanvasRenderingContext2D, ball: Ball) => {
    if (ball.isPotted) return;
    ctx.save();
    
    const shadowGrad = ctx.createRadialGradient(ball.position.x + 2, ball.position.y + 2, 0, ball.position.x + 2, ball.position.y + 2, ball.radius * 1.2);
    shadowGrad.addColorStop(0, 'rgba(0,0,0,0.5)');
    shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.beginPath();
    ctx.arc(ball.position.x + 2, ball.position.y + 2, ball.radius * 1.2, 0, Math.PI * 2);
    ctx.fillStyle = shadowGrad;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(ball.position.x, ball.position.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = ball.color;
    ctx.fill();

    const depthGrad = ctx.createRadialGradient(ball.position.x - ball.radius * 0.3, ball.position.y - ball.radius * 0.3, ball.radius * 0.2, ball.position.x, ball.position.y, ball.radius);
    depthGrad.addColorStop(0, 'rgba(255,255,255,0.1)');
    depthGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
    depthGrad.addColorStop(1, 'rgba(0,0,0,0.4)');
    ctx.fillStyle = depthGrad;
    ctx.fill();

    if (ball.type === 'stripe') {
      ctx.beginPath();
      ctx.arc(ball.position.x, ball.position.y, ball.radius, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#fdfdfd';
      ctx.fillRect(ball.position.x - ball.radius, ball.position.y - ball.radius * 0.4, ball.radius * 2, ball.radius * 0.8);
    }

    if (ball.type !== 'cue') {
      ctx.beginPath();
      ctx.arc(ball.position.x, ball.position.y, ball.radius * 0.48, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.9)';
      ctx.font = `bold ${ball.radius * 0.65}px Inter`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ball.number.toString(), ball.position.x, ball.position.y);
    }

    const specular = ctx.createRadialGradient(ball.position.x - ball.radius * 0.4, ball.position.y - ball.radius * 0.4, 1, ball.position.x - ball.radius * 0.4, ball.position.y - ball.radius * 0.4, ball.radius * 0.5);
    specular.addColorStop(0, 'rgba(255,255,255,0.8)');
    specular.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.beginPath();
    ctx.arc(ball.position.x, ball.position.y, ball.radius, 0, Math.PI * 2);
    ctx.fillStyle = specular;
    ctx.fill();
    
    ctx.restore();
  };

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);
    if (feltPatternRef.current) ctx.fillStyle = feltPatternRef.current;
    else ctx.fillStyle = TABLE_FELT_COLOR;
    ctx.fillRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 15;
    ctx.strokeRect(0, 0, TABLE_WIDTH, TABLE_HEIGHT);

    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(200, 0); ctx.lineTo(200, TABLE_HEIGHT);
    ctx.stroke();

    POCKET_POSITIONS.forEach(p => {
      const pGrad = ctx.createRadialGradient(p.x, p.y, POCKET_RADIUS * 0.5, p.x, p.y, POCKET_RADIUS);
      pGrad.addColorStop(0, '#000');
      pGrad.addColorStop(1, '#0f172a');
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_RADIUS, 0, Math.PI * 2);
      ctx.fillStyle = pGrad;
      ctx.fill();
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 5;
      ctx.stroke();
    });

    gameState.balls.forEach(ball => drawBall(ctx, ball));

    if (gameState.gameStatus === 'playing' && !gameState.isMoving) {
      const cueBall = gameState.balls.find(b => b.id === 0);
      if (cueBall) {
        if (gameState.isBallInHand) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(mousePos.x, mousePos.y, BALL_RADIUS, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(6, 182, 212, 0.2)';
          ctx.fill();
          ctx.strokeStyle = '#06b6d4';
          ctx.setLineDash([5, 5]);
          ctx.stroke();
          ctx.restore();
        } else {
          const progress = gameState.turnTimer / TURN_TIME_LIMIT;
          ctx.save();
          ctx.shadowBlur = 15;
          ctx.shadowColor = progress < 0.3 ? '#ef4444' : (gameState.currentPlayer === 1 ? CUE_PLAYER_1 : CUE_PLAYER_2);
          ctx.beginPath();
          ctx.arc(cueBall.position.x, cueBall.position.y, cueBall.radius + 15, -Math.PI/2, (-Math.PI/2) + (Math.PI * 2 * progress));
          ctx.strokeStyle = progress < 0.3 ? '#ef4444' : (gameState.currentPlayer === 1 ? CUE_PLAYER_1 : CUE_PLAYER_2);
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.stroke();
          ctx.restore();

          if (gameState.isAiming) {
            const dx = cueBall.position.x - mousePos.x;
            const dy = cueBall.position.y - mousePos.y;
            const angle = Math.atan2(dy, dx);
            const offset = 45 + gameState.cuePower * 4;
            
            ctx.save();
            ctx.translate(cueBall.position.x, cueBall.position.y);
            ctx.rotate(angle);
            ctx.shadowBlur = 10;
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowOffsetX = 5;
            ctx.shadowOffsetY = 5;
            const cueGrad = ctx.createLinearGradient(-offset, 0, -offset - 400, 0);
            cueGrad.addColorStop(0, '#fff');
            cueGrad.addColorStop(0.02, '#cbd5e1');
            cueGrad.addColorStop(0.2, '#475569');
            cueGrad.addColorStop(0.8, '#1e293b');
            cueGrad.addColorStop(1, '#020617');
            ctx.beginPath();
            ctx.moveTo(-offset, 0);
            ctx.lineTo(-offset - 400, 0);
            ctx.strokeStyle = cueGrad;
            ctx.lineWidth = 12;
            ctx.stroke();
            ctx.restore();

            ctx.beginPath();
            ctx.setLineDash([8, 12]);
            ctx.moveTo(cueBall.position.x, cueBall.position.y);
            ctx.lineTo(cueBall.position.x + Math.cos(angle) * 400, cueBall.position.y + Math.sin(angle) * 400);
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }
      }
    }
  }, [gameState, mousePos]);

  useEffect(() => {
    const animate = () => {
      updatePhysics();
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) draw(ctx);
      requestRef.current = requestAnimationFrame(animate);
    };
    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [updatePhysics, draw]);

  const handlePointerUpdate = (clientX: number, clientY: number) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    
    // Convert screen coordinates to canvas coordinates based on current scale
    const x = (clientX - rect.left) / scale;
    const y = (clientY - rect.top) / scale;
    
    setMousePos({ x, y });

    if (isAimingRef.current) {
      setGameState(prev => {
        const cue = prev.balls.find(b => b.id === 0);
        if (!cue) return prev;
        const d = Math.sqrt(Math.pow(cue.position.x - x, 2) + Math.pow(cue.position.y - y, 2));
        return { ...prev, cuePower: Math.min(Math.max((d - 40) / 4, 0), MAX_POWER) };
      });
    }
  };

  useEffect(() => {
    const handleGlobalMouseMove = (e: MouseEvent) => handlePointerUpdate(e.clientX, e.clientY);
    const handleGlobalTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) handlePointerUpdate(e.touches[0].clientX, e.touches[0].clientY);
    };

    const handleRelease = () => {
      if (isAimingRef.current) {
        setGameState(prev => {
          if (!prev.isAiming) return prev;
          const cue = prev.balls.find(b => b.id === 0);
          if (cue && prev.cuePower > 1.5) {
            const dx = cue.position.x - mousePos.x;
            const dy = cue.position.y - mousePos.y;
            const angle = Math.atan2(dy, dx);
            const newBalls = prev.balls.map(b => ({ ...b }));
            const cueIdx = newBalls.findIndex(b => b.id === 0);
            newBalls[cueIdx].velocity = { x: Math.cos(angle) * prev.cuePower, y: Math.sin(angle) * prev.cuePower };
            return { 
              ...prev, 
              isAiming: false, 
              isMoving: true, 
              cuePower: 0, 
              balls: newBalls,
              firstBallHit: null,
              cushionHitDuringShot: false,
              ballsPottedThisTurn: []
            };
          }
          return { ...prev, isAiming: false, cuePower: 0 };
        });
      }
    };

    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('touchmove', handleGlobalTouchMove, { passive: false });
    window.addEventListener('mouseup', handleRelease);
    window.addEventListener('touchend', handleRelease);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('touchmove', handleGlobalTouchMove);
      window.removeEventListener('mouseup', handleRelease);
      window.removeEventListener('touchend', handleRelease);
    };
  }, [mousePos, setGameState, scale]);

  const handlePointerDown = (clientX: number, clientY: number) => {
    if (gameState.isMoving) return;
    
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (clientX - rect.left) / scale;
    const y = (clientY - rect.top) / scale;
    const currentPos = { x, y };

    if (gameState.isBallInHand) {
      const canPlace = !gameState.balls.some(b => {
        if (b.id === 0 || b.isPotted) return false;
        const d = Math.sqrt(Math.pow(b.position.x - x, 2) + Math.pow(b.position.y - y, 2));
        return d < BALL_RADIUS * 2;
      });
      if (canPlace && x > BALL_RADIUS && x < TABLE_WIDTH - BALL_RADIUS && y > BALL_RADIUS && y < TABLE_HEIGHT - BALL_RADIUS) {
        setGameState(prev => ({
          ...prev,
          isBallInHand: false,
          balls: prev.balls.map(b => b.id === 0 ? { ...b, position: { ...currentPos }, velocity: { x: 0, y: 0 }, isPotted: false } : b)
        }));
      }
    } else {
      setGameState(prev => ({ ...prev, isAiming: true }));
    }
  };

  return (
    <div 
      ref={containerRef}
      className="relative p-2 sm:p-12 neural-glass rounded-[24px] sm:rounded-[64px] shadow-[0_40px_100px_rgba(0,0,0,0.8)] border-[8px] sm:border-[24px] border-slate-950 ring-1 ring-white/10 transition-transform duration-700 mx-auto overflow-hidden box-content"
      style={{ 
        width: `${TABLE_WIDTH * scale}px`, 
        height: `${TABLE_HEIGHT * scale}px` 
      }}
    >
      <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
        <canvas 
          ref={canvasRef} 
          width={TABLE_WIDTH} 
          height={TABLE_HEIGHT} 
          onMouseDown={(e) => handlePointerDown(e.clientX, e.clientY)}
          onTouchStart={(e) => {
            if (e.touches[0]) handlePointerDown(e.touches[0].clientX, e.touches[0].clientY);
          }}
          className="cursor-crosshair shadow-inner touch-none" 
        />
      </div>
    </div>
  );
};

export default PoolTable;
