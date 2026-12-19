export type GameScreen = 'MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'CREDITS' | 'EDITOR';

export type LevelId = 'level1' | 'level2';

export type PlayerMode = 'CUBE' | 'SHIP';

export type GravityDir = 1 | -1; // 1 = normal (down), -1 = inverted (up)

export type CubeSkinId = 'classic' | 'cyber' | 'crimson' | 'emerald';

export type ShipSkinId = 'classic' | 'rocket' | 'comet' | 'shark';

export type AchievementId =
  | 'practice_first'
  | 'practice_both'
  | 'practice_checkpoint5'
  | 'clear_level1'
  | 'clear_level2'
  | 'flawless_level1'
  | 'flawless_level2'
  | 'progress_50'
  | 'progress_90'
  | 'sky_50'
  | 'attempts_10'
  | 'attempts_50'
  | 'builder'
  | 'stylist';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  category: 'practice' | 'clear' | 'flawless' | 'progress' | 'persistence' | 'creative';
}

export type EditorTool =
  | 'block'
  | 'spike'
  | 'spikeDown'
  | 'pad'
  | 'portalShip'
  | 'portalCube'
  | 'portalGravityInvert'
  | 'portalGravityNormal'
  | 'finish'
  | 'erase';

export type ObstacleKind = Exclude<EditorTool, 'erase'>;

export interface LevelItem {
  kind: ObstacleKind;
  x: number; // grid tile coordinate (left edge)
  y: number; // grid tile coordinate from floor (0 = resting on floor, positive goes UP)
  w?: number; // width in tiles (default 1)
  h?: number; // height in tiles (default 1)
  finale?: boolean; // highlights the final spikes in Act 3
}

export interface Checkpoint {
  x: number;
  y: number;
  vy: number;
  angle: number;
  mode: PlayerMode;
  gravity: GravityDir;
  onGround: boolean;
  shipFactor: number;
  triggeredPortals: number[];
  triggeredPads: number[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  vRot: number;
  shape: 'square' | 'triangle' | 'circle';
}

export interface TrailPoint {
  x: number;
  y: number;
  alpha: number;
  color: string;
  mode: PlayerMode;
}

export interface GameHUDState {
  progress: number; // 0..100
  bestProgress: number; // 0..100
  attempts: number;
  mode: PlayerMode;
  gravity: GravityDir;
  sectionLabel: string;
  elapsedSeconds: number;
  muted: boolean;
  checkpointCount: number;
  practiceMode: boolean;
}

export interface VictoryStats {
  attempts: number;
  runTimeSeconds: number;
  totalTimeSeconds: number;
  isPractice: boolean;
  checkpointsUsed: number;
}

export const TILE = 56;
export const SPEED = 370; // px/s (~6.61 tiles/sec)
export const SHIP_CEILING_TILES = 9; // corridor height in tiles during ship section

// Cube physics (calibrated so jump peak = 2.20 tiles, flat distance = 4.07 tiles)
export const CUBE_GRAVITY = 2600;
export const CUBE_JUMP_VEL = -800; // upward (in canvas coords where negative y is UP)
export const PAD_JUMP_VEL = -1056; // 1.32x jump height -> 3.82 tiles peak

// Ship physics
export const SHIP_GRAVITY = 1320;
export const SHIP_THRUST = 1560;
export const SHIP_MAX_VY = 430;

export const PLAYER_SIZE = 50; // collision width/height inside 56px grid
