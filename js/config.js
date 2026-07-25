export const CONFIG = {
  MAP_SIZE: 4800,
  TILE_SIZE: 64,
  PLAYER_RADIUS: 14,
  CRATE_COUNT: 60,
  BUILDING_COUNT: 20,
  TREE_COUNT: 80,
  BUSH_COUNT: 50,
  ZONE_DAMAGE_BASE: 5,
  TARGET_MODE_PROBABILITY: 0.8,   // 80% chance bot focuses player in "THE Target" mode (20% chance fights other bots)
  PING_INTERVAL: 10,               // seconds between pings
  PING_HUNT_DURATION: 5,           // seconds bots chase after a ping
  PING_FIRST_DELAY: 5,             // seconds before the first ping
  PING_PULSE_DURATION: 1.5,        // seconds the minimap pulse is visible
};

export const ZONE_PHASES = [
  { delay: 30, shrinkTime: 30, radiusPct: 0.45 },
  { delay: 25, shrinkTime: 25, radiusPct: 0.32 },
  { delay: 20, shrinkTime: 20, radiusPct: 0.20 },
  { delay: 15, shrinkTime: 15, radiusPct: 0.10 },
  { delay: 10, shrinkTime: 10, radiusPct: 0.03 },
];

export const NEON_COLORS = {
  groundDark: '#0a001a',
  groundLight: '#050010',
  gridLine: 'rgba(255, 0, 255, 0.12)',
  borderGlow: '#ff00ff',
  playerGlow: '#00aaff',
  zoneBorder: '#ff0066',
};

export const NEON_BOT_COLORS = [
  { name: 'Hot Pink',        start: '#ff0088', end: '#ff44cc', glow: '#ff0088' },
  { name: 'Acid Lime',       start: '#88ff00', end: '#ccff00', glow: '#88ff00' },
  { name: 'Electric Orange', start: '#ff4400', end: '#ff8800', glow: '#ff4400' },
  { name: 'Neon Yellow',     start: '#ffdd00', end: '#ffff44', glow: '#ffdd00' },
  { name: 'Cyber Cyan',      start: '#00ccff', end: '#00ffff', glow: '#00ccff' },
  { name: 'Plasma Purple',   start: '#8800ff', end: '#cc44ff', glow: '#8800ff' },
  { name: 'Lava Red',        start: '#ff0000', end: '#ff4444', glow: '#ff0000' },
  { name: 'Mint Green',      start: '#00ff88', end: '#44ffaa', glow: '#00ff88' },
  { name: 'Coral',           start: '#ff6666', end: '#ff9999', glow: '#ff6666' },
  { name: 'Electric Blue',   start: '#0044ff', end: '#4488ff', glow: '#0044ff' },
];

export const WEAPON_TRAILS = {
  pistol:     { color: '#ffcc00', length: 8,  shadowBlur: 6 },
  shotgun:    { color: '#ff4400', length: 6,  shadowBlur: 6 },
  shotgunPro: { color: '#ff0000', length: 5,  shadowBlur: 6 },
  rifle:      { color: '#00ff88', length: 12, shadowBlur: 6 },
  sniper:     { color: '#ff0088', length: 20, shadowBlur: 6 },
};
