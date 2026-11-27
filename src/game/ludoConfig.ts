export type PlayerColor = 'blue' | 'red' | 'green' | 'yellow';
export type TokenStyle = 'CLASSIC' | 'PAWN_3D';
export type ComputerRuleMode = 'NORMAL' | 'BLOCK';
export const APP_VERSION = 'V1.0.1.2';

export interface GridPoint {
  row: number;
  col: number;
}

export const TURN_ORDER: PlayerColor[] = ['red', 'blue', 'green', 'yellow'];

export const PLAYER_LABELS: Record<PlayerColor, string> = {
  red: 'You (Red)',
  blue: 'Blue Bot',
  green: 'Green Bot',
  yellow: 'Yellow Bot',
};

export const COLOR_PALETTE: Record<
  PlayerColor,
  {
    main: string;
    light: string;
    dark: string;
    deep: string;
    glow: string;
    tileTop: string;
    tileBottom: string;
  }
> = {
  red: {
    main: '#D92228',
    light: '#EF4444',
    dark: '#9E1419',
    deep: '#6E0A0E',
    glow: 'rgba(217, 34, 40, 0.38)',
    tileTop: '#F04E53',
    tileBottom: '#C81D23',
  },
  green: {
    main: '#119E39',
    light: '#22C55E',
    dark: '#0A6F26',
    deep: '#064A18',
    glow: 'rgba(17, 158, 57, 0.38)',
    tileTop: '#24B94E',
    tileBottom: '#0E8830',
  },
  blue: {
    main: '#1E6CEB',
    light: '#448DF9',
    dark: '#1246A6',
    deep: '#0B2D70',
    glow: 'rgba(30, 108, 235, 0.42)',
    tileTop: '#3E87F7',
    tileBottom: '#185DD0',
  },
  yellow: {
    main: '#DFA713',
    light: '#F3C12C',
    dark: '#A37606',
    deep: '#6B4C02',
    glow: 'rgba(223, 167, 19, 0.38)',
    tileTop: '#EFC032',
    tileBottom: '#C9920B',
  },
};

/**
 * 52-square clockwise outer perimeter path (0-indexed row, col in 15x15 grid).
 * Index 0 starts at (row 6, col 1) — the Green start star.
 */
export const OUTER_TRACK: GridPoint[] = [
  // Left arm top row (moving right)
  { row: 6, col: 1 }, // 0: Green start star
  { row: 6, col: 2 }, // 1
  { row: 6, col: 3 }, // 2
  { row: 6, col: 4 }, // 3
  { row: 6, col: 5 }, // 4
  // Top arm left col (moving up)
  { row: 5, col: 6 }, // 5
  { row: 4, col: 6 }, // 6
  { row: 3, col: 6 }, // 7
  { row: 2, col: 6 }, // 8: Grey safe star
  { row: 1, col: 6 }, // 9
  { row: 0, col: 6 }, // 10
  // Top center turn entry
  { row: 0, col: 7 }, // 11: Yellow home entry turn
  // Top arm right col (moving down)
  { row: 0, col: 8 }, // 12
  { row: 1, col: 8 }, // 13: Yellow start star
  { row: 2, col: 8 }, // 14
  { row: 3, col: 8 }, // 15
  { row: 4, col: 8 }, // 16
  { row: 5, col: 8 }, // 17
  // Right arm top row (moving right)
  { row: 6, col: 9 }, // 18
  { row: 6, col: 10 }, // 19
  { row: 6, col: 11 }, // 20
  { row: 6, col: 12 }, // 21: Grey safe star
  { row: 6, col: 13 }, // 22
  { row: 6, col: 14 }, // 23
  // Right center turn entry
  { row: 7, col: 14 }, // 24: Blue home entry turn
  // Right arm bottom row (moving left)
  { row: 8, col: 14 }, // 25
  { row: 8, col: 13 }, // 26: Blue start star
  { row: 8, col: 12 }, // 27
  { row: 8, col: 11 }, // 28
  { row: 8, col: 10 }, // 29
  { row: 8, col: 9 }, // 30
  // Bottom arm right col (moving down)
  { row: 9, col: 8 }, // 31
  { row: 10, col: 8 }, // 32
  { row: 11, col: 8 }, // 33
  { row: 12, col: 8 }, // 34: Grey safe star
  { row: 13, col: 8 }, // 35
  { row: 14, col: 8 }, // 36
  // Bottom center turn entry
  { row: 14, col: 7 }, // 37: Red home entry turn
  // Bottom arm left col (moving up)
  { row: 14, col: 6 }, // 38
  { row: 13, col: 6 }, // 39: Red start star
  { row: 12, col: 6 }, // 40
  { row: 11, col: 6 }, // 41
  { row: 10, col: 6 }, // 42
  { row: 9, col: 6 }, // 43
  // Left arm bottom row (moving left)
  { row: 8, col: 5 }, // 44
  { row: 8, col: 4 }, // 45
  { row: 8, col: 3 }, // 46
  { row: 8, col: 2 }, // 47: Grey safe star
  { row: 8, col: 1 }, // 48
  { row: 8, col: 0 }, // 49
  // Left center turn entry
  { row: 7, col: 0 }, // 50: Green home entry turn
  // Left top corner
  { row: 6, col: 0 }, // 51
];

export const START_TRACK_INDEX: Record<PlayerColor, number> = {
  blue: 0,
  green: 13,
  yellow: 26,
  red: 39,
};

export const SAFE_TRACK_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export const HOME_STRETCH_TRACKS: Record<PlayerColor, GridPoint[]> = {
  blue: [
    { row: 7, col: 1 },
    { row: 7, col: 2 },
    { row: 7, col: 3 },
    { row: 7, col: 4 },
    { row: 7, col: 5 },
  ],
  green: [
    { row: 1, col: 7 },
    { row: 2, col: 7 },
    { row: 3, col: 7 },
    { row: 4, col: 7 },
    { row: 5, col: 7 },
  ],
  yellow: [
    { row: 7, col: 13 },
    { row: 7, col: 12 },
    { row: 7, col: 11 },
    { row: 7, col: 10 },
    { row: 7, col: 9 },
  ],
  red: [
    { row: 13, col: 7 },
    { row: 12, col: 7 },
    { row: 11, col: 7 },
    { row: 10, col: 7 },
    { row: 9, col: 7 },
  ],
};

/**
 * Center positions (in 0..15 grid cell coordinates) for each player's 4 yard slots.
 */
export const YARD_SLOTS: Record<PlayerColor, GridPoint[]> = {
  blue: [
    { row: 1.52, col: 1.52 },
    { row: 1.52, col: 3.48 },
    { row: 3.48, col: 1.52 },
    { row: 3.48, col: 3.48 },
  ],
  green: [
    { row: 1.52, col: 10.52 },
    { row: 1.52, col: 12.48 },
    { row: 3.48, col: 10.52 },
    { row: 3.48, col: 12.48 },
  ],
  red: [
    { row: 10.52, col: 1.52 },
    { row: 10.52, col: 3.48 },
    { row: 12.48, col: 1.52 },
    { row: 12.48, col: 3.48 },
  ],
  yellow: [
    { row: 10.52, col: 10.52 },
    { row: 10.52, col: 12.48 },
    { row: 12.48, col: 10.52 },
    { row: 12.48, col: 12.48 },
  ],
};

/**
 * Center home triangle resting anchor points (top-left of 1x1 cell coordinate, so +0.5 is center)
 */
export const HOME_GOAL_ANCHOR: Record<PlayerColor, GridPoint> = {
  green: { row: 6.1, col: 7.0 },
  yellow: { row: 7.0, col: 7.9 },
  red: { row: 7.9, col: 7.0 },
  blue: { row: 7.0, col: 6.1 },
};

export type BoardRotationDeg = 0 | 90 | 180 | 270;

export function getBoardRotationForBottomColor(bottomColor?: PlayerColor | null): BoardRotationDeg {
  switch (bottomColor) {
    case 'blue':
      return 270;
    case 'green':
      return 180;
    case 'yellow':
      return 90;
    case 'red':
    default:
      return 0;
  }
}

export function rotateBoardPoint(
  x: number,
  y: number,
  deg: BoardRotationDeg
): { x: number; y: number } {
  switch (deg) {
    case 90:
      return { x: 15 - y, y: x };
    case 180:
      return { x: 15 - x, y: 15 - y };
    case 270:
      return { x: y, y: 15 - x };
    case 0:
    default:
      return { x, y };
  }
}

export function getCornerColorsForRotation(deg: BoardRotationDeg): {
  topLeft: PlayerColor;
  topRight: PlayerColor;
  bottomLeft: PlayerColor;
  bottomRight: PlayerColor;
} {
  switch (deg) {
    case 90:
      return { topLeft: 'red', topRight: 'blue', bottomLeft: 'yellow', bottomRight: 'green' };
    case 180:
      return { topLeft: 'yellow', topRight: 'red', bottomLeft: 'green', bottomRight: 'blue' };
    case 270:
      return { topLeft: 'green', topRight: 'yellow', bottomLeft: 'blue', bottomRight: 'red' };
    case 0:
    default:
      return { topLeft: 'blue', topRight: 'green', bottomLeft: 'red', bottomRight: 'yellow' };
  }
}

