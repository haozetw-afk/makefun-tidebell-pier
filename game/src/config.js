// Tidebell Pier — every table the game balances on: spots, species, bait and gear.
// A species cares about three things: which spot, how deep the cast landed, and
// what hour it is. Reading those three is the whole skill of choosing a cast.

export const W = 1280;
export const H = 720;
export const DAY_START = 6; // 06:00, first light on the pier
export const DAY_END = 22; // 22:00, the harbour bell rings the day shut
export const DAY_GOAL = 500; // coins of catch to make the day "worth it"

export const SPOTS = [
  {
    id: 'shallows', name: 'Pier Shallows', key: '1',
    blurb: 'Warm water under the boards. Easy fish, honest coins.',
    sky: ['#ffd9a0', '#ffb37e', '#7ec8c0'], water: ['#3fa7a0', '#1d6f74', '#0d4450'],
    depthMax: 0.45, biteSpeed: 1.25,
  },
  {
    id: 'kelp', name: 'Kelp Rocks', key: '2',
    blurb: 'Green shadows between the rocks. Better fish hide here.',
    sky: ['#cfe8b8', '#8fd0b2', '#4d9a8f'], water: ['#2e8f7a', '#17685c', '#0a3f42'],
    depthMax: 0.75, biteSpeed: 1.0,
  },
  {
    id: 'buoy', name: 'The Tide Bell Buoy', key: '3',
    blurb: 'Deep water past the bell. Slow bites, serious money.',
    sky: ['#f7c8d8', '#b48ec7', '#4a5a9e'], water: ['#3a6ea8', '#21497e', '#10294f'],
    depthMax: 1.0, biteSpeed: 0.8,
  },
];

// depth: [shallow, deep] band of cast power (0..1) the species feeds in.
// hours: [from, to] in 24h clock; a band wrapping past midnight is written [20, 30].
// fight: how hard it pulls. value: coins per kilogram. weight: [min, max] kg.
export const SPECIES = [
  { id: 'sprat', name: 'Silver Sprat', spot: 0, depth: [0.02, 0.35], hours: [6, 22], rarity: 10, weight: [0.1, 0.5], value: 26, fight: 0.35, body: '#cfe3ea', fin: '#7fa8ba', belly: '#f4fafc', shape: 'slim' },
  { id: 'perch', name: 'Boardwalk Perch', spot: 0, depth: [0.1, 0.45], hours: [6, 20], rarity: 8, weight: [0.4, 1.6], value: 34, fight: 0.55, body: '#e8b25a', fin: '#b96a32', belly: '#ffe9bd', shape: 'deep' },
  { id: 'mullet', name: 'Harbour Mullet', spot: 0, depth: [0.25, 0.5], hours: [8, 19], rarity: 5, weight: [0.8, 2.8], value: 42, fight: 0.8, body: '#9db8a4', fin: '#5d7d68', belly: '#e6f0e4', shape: 'slim' },
  { id: 'dusk-eel', name: 'Dusk Eel', spot: 0, depth: [0.3, 0.55], hours: [18, 30], rarity: 3, weight: [0.6, 2.2], value: 78, fight: 1.05, body: '#5a6b8a', fin: '#33415e', belly: '#aebad2', shape: 'eel' },
  { id: 'kelp-bream', name: 'Kelp Bream', spot: 1, depth: [0.15, 0.55], hours: [6, 21], rarity: 8, weight: [0.5, 2.0], value: 46, fight: 0.7, body: '#7fc46a', fin: '#3e7d3a', belly: '#e4f4cf', shape: 'deep' },
  { id: 'rockling', name: 'Painted Rockling', spot: 1, depth: [0.35, 0.75], hours: [7, 22], rarity: 5, weight: [0.7, 2.6], value: 62, fight: 0.95, body: '#d96f4e', fin: '#8f3a24', belly: '#ffd9b8', shape: 'slim' },
  { id: 'seahorse', name: 'Gilded Seahorse', spot: 1, depth: [0.2, 0.5], hours: [9, 17], rarity: 1.2, weight: [0.05, 0.2], value: 900, fight: 0.25, body: '#f2c94c', fin: '#c98f1e', belly: '#fff3c4', shape: 'horse' },
  { id: 'kelp-pike', name: 'Kelp Pike', spot: 1, depth: [0.5, 0.85], hours: [6, 12], rarity: 3.5, weight: [1.5, 5.0], value: 74, fight: 1.35, body: '#4e7d4a', fin: '#2c4f2e', belly: '#d8e8c8', shape: 'pike' },
  { id: 'bell-cod', name: 'Bell Cod', spot: 2, depth: [0.45, 0.85], hours: [6, 22], rarity: 7, weight: [1.2, 4.5], value: 68, fight: 1.1, body: '#8a97b8', fin: '#4c5a7d', belly: '#e8ecf6', shape: 'deep' },
  { id: 'lanternfish', name: 'Lanternfish', spot: 2, depth: [0.6, 1.0], hours: [17, 30], rarity: 4, weight: [0.3, 1.1], value: 150, fight: 0.85, body: '#3c4a7d', fin: '#ffd76a', belly: '#8fa3d9', shape: 'slim' },
  { id: 'tuna', name: 'Tidebell Tuna', spot: 2, depth: [0.7, 1.0], hours: [7, 18], rarity: 2.6, weight: [4, 14], value: 96, fight: 1.9, body: '#2e6ea8', fin: '#173f63', belly: '#dceefc', shape: 'pike' },
  { id: 'old-bell', name: 'Old Bell, the Grouper', spot: 2, depth: [0.85, 1.0], hours: [19, 30], rarity: 0.7, weight: [9, 22], value: 140, fight: 2.6, body: '#6b4a7d', fin: '#3d2849', belly: '#cdb4dd', shape: 'deep' },
];

export const BAITS = [
  { id: 'worm', name: 'Pier Worms', price: 0, bite: 1.0, rare: 1.0, blurb: 'Free. Everything nibbles.' },
  { id: 'shrimp', name: 'Pink Shrimp', price: 6, bite: 1.35, rare: 1.5, blurb: '6c a cast. Faster, choosier.' },
  { id: 'glow', name: 'Glow Lure', price: 14, bite: 1.15, rare: 2.6, blurb: '14c a cast. Tempts rarities.' },
];

export const RODS = [
  { name: 'Bamboo Pole', price: 0, cast: 0.62, reel: 1.0 },
  { name: 'Split-Cane Rod', price: 180, cast: 0.82, reel: 1.25 },
  { name: 'Tidebell Carbon', price: 520, cast: 1.0, reel: 1.55 },
];

export const LINES = [
  { name: 'Twine Line', price: 0, strength: 1.0 },
  { name: 'Braided Line', price: 150, strength: 1.45 },
  { name: 'Bellwire Line', price: 460, strength: 2.1 },
];

export const PALETTE = {
  ink: '#12283c', paper: '#fff6e3', cream: '#ffe9bd', gold: '#f2c94c',
  coral: '#ff7a59', teal: '#1d6f74', deep: '#0d2b3e', good: '#57c785',
  warn: '#ffb347', bad: '#ff5a5a', panel: 'rgba(10,32,48,0.82)',
};
