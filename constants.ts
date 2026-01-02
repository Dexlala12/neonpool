
export const TABLE_WIDTH = 800;
export const TABLE_HEIGHT = 400;
export const BALL_RADIUS = 10;
export const FRICTION = 0.99; // Highly polished competitive slate feel
export const POCKET_RADIUS = 24;
export const MAX_POWER = 35;
export const TURN_TIME_LIMIT = 10; // Strict 10-second competitive rule

export const TABLE_FELT_COLOR = '#3d8c40'; // Professional Light Green Billiard Felt
export const TABLE_BORDER_COLOR = '#1e293b';
export const CUE_PLAYER_1 = '#06b6d4'; 
export const CUE_PLAYER_2 = '#a855f7'; 

export const BALL_COLORS: Record<number, string> = {
  0: '#ffffff', // Cue
  1: '#facc15', // Yellow
  2: '#1d4ed8', // Blue
  3: '#b91c1c', // Red
  4: '#5b21b6', // Purple
  5: '#ea580c', // Orange
  6: '#166534', // Green
  7: '#7f1d1d', // Maroon
  8: '#0f172a', // Black
  9: '#facc15', // Stripe Yellow
  10: '#1d4ed8', // Stripe Blue
  11: '#b91c1c', // Stripe Red
  12: '#5b21b6', // Stripe Purple
  13: '#ea580c', // Stripe Orange
  14: '#166534', // Stripe Green
  15: '#7f1d1d', // Stripe Maroon
};

export const POCKET_POSITIONS = [
  { x: 0, y: 0 },
  { x: TABLE_WIDTH / 2, y: 0 },
  { x: TABLE_WIDTH, y: 0 },
  { x: 0, y: TABLE_HEIGHT },
  { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT },
  { x: TABLE_WIDTH, y: TABLE_HEIGHT },
];

export const getInitialRack = () => {
  const rack: any[] = [];
  const startX = 580;
  const startY = 200;
  const spacing = (BALL_RADIUS * 2) + 0.1;

  const positions = [
    [0, 0], 
    [1, -0.5], [1, 0.5],
    [2, -1], [2, 0], [2, 1],
    [3, -1.5], [3, -0.5], [3, 0.5], [3, 1.5],
    [4, -2], [4, -1], [4, 0], [4, 1], [4, 2]
  ];

  const ballNumbers = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 6, 13, 7, 14, 15];

  positions.forEach((pos, i) => {
    const num = ballNumbers[i];
    rack.push({
      id: num,
      type: num === 8 ? 'black' : (num < 8 ? 'solid' : 'stripe'),
      position: { 
        x: startX + pos[0] * (spacing * 0.866),
        y: startY + pos[1] * spacing 
      },
      velocity: { x: 0, y: 0 },
      radius: BALL_RADIUS,
      number: num,
      color: BALL_COLORS[num],
      isPotted: false
    });
  });

  return rack;
};
