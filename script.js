/*
  script.js
  Multi-level adventure exploration game using plain JavaScript
  and the HTML5 Canvas 2D API.
  Levels:
    1. The Forgotten Meadow (beginner-friendly)
    2. The Lost Ruins       (more walls, narrow paths, extra landmarks)
    3. The Ember Highlands  (challenging maze-like paths, tighter fog)
*/

// ------------------------------------------------------------
// 1. Grab references to HTML elements
// ------------------------------------------------------------
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const levelSubtitle = document.getElementById("levelSubtitle");
const levelTitle = document.getElementById("levelTitle");
const levelBtns = [
  document.getElementById("level1Btn"),
  document.getElementById("level2Btn"),
  document.getElementById("level3Btn")
];

const levelBadge = document.getElementById("levelBadge");
const statusText = document.getElementById("statusText");
const percentText = document.getElementById("percentText");
const progressFill = document.getElementById("progressFill");
const scoreText = document.getElementById("scoreText");
const pointsText = document.getElementById("pointsText");
const timeItem = document.getElementById("timeItem");
const timeText = document.getElementById("timeText");

const startBtn = document.getElementById("startBtn");
const pauseBtn = document.getElementById("pauseBtn");
const resumeBtn = document.getElementById("resumeBtn");
const restartBtn = document.getElementById("restartBtn");
const nextLevelBtn = document.getElementById("nextLevelBtn");
const soundBtn = document.getElementById("soundBtn");

// ------------------------------------------------------------
// 2. Game constants and state variables
// ------------------------------------------------------------
const AREA_EXPLORE_POINTS = 5; // Points awarded once for each newly explored map cell

// Logical grid used to calculate the explored map percentage
const CELL_SIZE = 40;
const GRID_COLS = canvas.width / CELL_SIZE;
const GRID_ROWS = canvas.height / CELL_SIZE;
const TOTAL_CELLS = GRID_COLS * GRID_ROWS;
const exploredCells = new Set();
let explorationPercent = 0;

// Offscreen canvas that stores the dark fog-of-war permanently
const fogCanvas = document.createElement("canvas");
fogCanvas.width = canvas.width;
fogCanvas.height = canvas.height;
const fogCtx = fogCanvas.getContext("2d");

let currentLevelIndex = 0;
let isRunning = false;
let isPaused = false;
let isComplete = false;
let isLost = false;
let timeRemaining = null;     // Seconds left in Level 2 & 3 (null in Level 1)
let timerId = null;           // Interval handle for the countdown timer
let animationFrameId = null;
let discoveryPoints = 0;
let discoveryMessage = "";
let discoveryTimer = 0;

// Track which movement keys are currently held down
const keysPressed = {};

// Player explorer properties: position, size, movement speed, and direction
const player = {
  x: 112,
  y: 372,
  size: 16,
  speed: 3.6,
  vx: 0,
  vy: 0,
  accel: 0.45,
  friction: 0.80,
  facing: 1,
  walkCycle: 0
};

// Active level runtime data
let relics = [];
let landmarks = [];
let hazards = [];             // Moving blockers (empty in Level 1)
let hitCooldown = 0;          // Brief grace period after bumping a hazard
let particles = [];           // Sparkle particles for discoveries & exploration
let floatingTexts = [];       // Floating "+pts" popups
let animTime = 0;             // Smooth global animation clock
let soundEnabled = true;      // Toggled by the Sound On/Off button
let audioCtx = null;          // Created lazily on first sound playback

// ------------------------------------------------------------
// 3. Level definitions (3 distinct maps with escalating challenge)
// ------------------------------------------------------------
const LEVELS = [
  // ---------- LEVEL 1: THE FORGOTTEN MEADOW ----------
  {
    subtitle: "Level 1 · Beginner Exploration",
    title: "The Forgotten Meadow",
    revealRadius: 96,
    timeLimit: null, // No timer in Level 1
    fogColor: "rgba(22, 30, 26, 0.90)",
    start: { x: 112, y: 372 },
    theme: {
      groundA: "#b9c98f",
      groundB: "#c9d198",
      groundC: "#aebe82",
      waterEdge: "#d9c89a",
      waterBorder: "#487c8c",
      waterMain: "#5ea3b8",
      waterLight: "#82c2d4",
      pathEdge: "rgba(122, 92, 56, 0.55)",
      pathMain: "#e2cfa0",
      wallMain: "#8c8578",
      wallTop: "#b5aea0",
      wallStroke: "#4f4a41",
      treeDark: "#2f5d3a",
      treeLight: "#3f784c",
      mountainLit: "#8f8373",
      mountainShade: "#6b6154"
    },
    mountains: [
      { x: 118, y: 122, width: 112, height: 88, snow: true },
      { x: 185, y: 134, width: 96, height: 74, snow: true },
      { x: 74, y: 145, width: 82, height: 60, snow: false },
      { x: 244, y: 128, width: 80, height: 58, snow: false },
      { x: 635, y: 118, width: 116, height: 92, snow: true },
      { x: 710, y: 136, width: 96, height: 74, snow: true },
      { x: 576, y: 132, width: 78, height: 56, snow: false }
    ],
    pineTrees: [
      { x: 52, y: 205, size: 19 }, { x: 84, y: 222, size: 22 }, { x: 58, y: 256, size: 20 },
      { x: 118, y: 205, size: 18 }, { x: 148, y: 228, size: 16 },
      { x: 312, y: 102, size: 17 }, { x: 342, y: 84, size: 19 },
      { x: 486, y: 86, size: 18 }, { x: 518, y: 106, size: 21 }, { x: 544, y: 142, size: 18 },
      { x: 734, y: 210, size: 21 }, { x: 702, y: 228, size: 19 }, { x: 752, y: 252, size: 22 },
      { x: 726, y: 292, size: 19 }, { x: 748, y: 332, size: 21 }, { x: 696, y: 344, size: 18 },
      { x: 656, y: 378, size: 20 }, { x: 718, y: 392, size: 22 },
      { x: 248, y: 404, size: 20 }, { x: 284, y: 422, size: 18 }, { x: 320, y: 398, size: 19 },
      { x: 528, y: 392, size: 20 }, { x: 566, y: 416, size: 19 }, { x: 604, y: 398, size: 21 }
    ],
    oakTrees: [
      { x: 178, y: 296, size: 15 }, { x: 210, y: 324, size: 13 }, { x: 274, y: 212, size: 14 },
      { x: 536, y: 210, size: 15 }, { x: 568, y: 246, size: 13 }, { x: 626, y: 318, size: 15 },
      { x: 468, y: 372, size: 14 }, { x: 196, y: 420, size: 14 }
    ],
    rocks: [
      { x: 132, y: 158, r: 10 }, { x: 152, y: 164, r: 7 }, { x: 278, y: 152, r: 9 },
      { x: 356, y: 154, r: 8 }, { x: 472, y: 178, r: 10 }, { x: 492, y: 186, r: 6 },
      { x: 602, y: 162, r: 11 }, { x: 624, y: 170, r: 7 }, { x: 678, y: 186, r: 9 },
      { x: 350, y: 312, r: 9 }, { x: 368, y: 320, r: 6 }, { x: 444, y: 344, r: 10 },
      { x: 158, y: 398, r: 8 }, { x: 590, y: 360, r: 9 }, { x: 606, y: 368, r: 6 }
    ],
    walls: [
      { x: 185, y: 248, width: 64, height: 14 },
      { x: 562, y: 194, width: 14, height: 52 }
    ],
    lake: { x: 416, y: 128, rx: 55, ry: 28 },
    riverPoints: [
      { x: 418, y: 0 }, { x: 412, y: 40 }, { x: 418, y: 80 }, { x: 416, y: 128 },
      { x: 416, y: 170 }, { x: 404, y: 210 }, { x: 405, y: 264 }, { x: 414, y: 310 },
      { x: 408, y: 355 }, { x: 400, y: 400 }, { x: 400, y: 445 }, { x: 398, y: 480 }
    ],
    bridges: [
      { x: 376, y: 248, width: 58, height: 32 }
    ],
    pathPoints: [
      { x: 112, y: 372 }, { x: 170, y: 290 }, { x: 238, y: 196 },
      { x: 330, y: 240 }, { x: 405, y: 264 }, { x: 522, y: 270 }, { x: 676, y: 242 }
    ],
    relics: [
      { x: 238, y: 196, radius: 13 },
      { x: 522, y: 270, radius: 13 },
      { x: 676, y: 242, radius: 13 }
    ],
    landmarks: [
      { id: "hut", type: "hut", name: "Cozy Hut", x: 86, y: 344, radius: 42, points: 50 },
      { id: "sign", type: "sign", name: "Trail Signboard", x: 162, y: 312, radius: 34, points: 30 },
      { id: "arch", type: "arch", name: "Stone Arch", x: 216, y: 178, radius: 42, points: 60 },
      { id: "pond", type: "label", name: "Whispering Pond", x: 416, y: 128, radius: 74, points: 40 },
      { id: "bridge", type: "label", name: "Old Bridge", x: 405, y: 264, radius: 44, points: 50 },
      { id: "treasure", type: "treasure", name: "Treasure Spot", x: 522, y: 332, radius: 34, points: 100 },
      { id: "shrine", type: "shrine", name: "Sunlit Shrine", x: 636, y: 248, radius: 42, points: 80 }
    ],
    hazards: [] // Level 1 stays completely free of moving blockers
  },

  // ---------- LEVEL 2: THE LOST RUINS ----------
  {
    subtitle: "Level 2 · Narrow Ruins & Obstacles",
    title: "The Lost Ruins",
    revealRadius: 82,
    timeLimit: 120, // 2:00 countdown
    fogColor: "rgba(24, 22, 18, 0.93)",
    start: { x: 76, y: 404 },
    theme: {
      groundA: "#bfb08c",
      groundB: "#cbbd96",
      groundC: "#a89d76",
      waterEdge: "#9f9579",
      waterBorder: "#3a5e63",
      waterMain: "#4d7c82",
      waterLight: "#72a3a8",
      pathEdge: "rgba(92, 74, 48, 0.55)",
      pathMain: "#ded1b1",
      wallMain: "#7d776c",
      wallTop: "#a8a194",
      wallStroke: "#423e38",
      treeDark: "#3b593c",
      treeLight: "#4c704c",
      mountainLit: "#7d7568",
      mountainShade: "#595248"
    },
    mountains: [
      { x: 105, y: 112, width: 108, height: 84, snow: false },
      { x: 175, y: 116, width: 92, height: 70, snow: false },
      { x: 660, y: 106, width: 120, height: 88, snow: true },
      { x: 730, y: 128, width: 90, height: 68, snow: false }
    ],
    pineTrees: [
      { x: 48, y: 176, size: 18 }, { x: 76, y: 204, size: 20 }, { x: 52, y: 274, size: 18 },
      { x: 742, y: 196, size: 20 }, { x: 716, y: 236, size: 19 }, { x: 746, y: 312, size: 21 },
      { x: 718, y: 382, size: 20 }, { x: 682, y: 416, size: 18 },
      { x: 268, y: 422, size: 19 }, { x: 306, y: 432, size: 17 }
    ],
    oakTrees: [
      { x: 142, y: 158, size: 14 }, { x: 492, y: 104, size: 14 },
      { x: 616, y: 378, size: 15 }, { x: 454, y: 422, size: 13 }
    ],
    rocks: [
      { x: 188, y: 154, r: 10 }, { x: 206, y: 162, r: 7 }, { x: 320, y: 184, r: 10 },
      { x: 340, y: 192, r: 7 }, { x: 486, y: 194, r: 10 }, { x: 510, y: 204, r: 7 },
      { x: 256, y: 356, r: 10 }, { x: 276, y: 364, r: 6 }, { x: 562, y: 322, r: 9 },
      { x: 584, y: 332, r: 7 }, { x: 648, y: 182, r: 11 }, { x: 668, y: 192, r: 7 },
      { x: 146, y: 356, r: 9 }, { x: 430, y: 318, r: 8 }
    ],
    // Narrow corridors & courtyard walls creating a more challenging layout
    walls: [
      { x: 136, y: 230, width: 118, height: 14 },
      { x: 136, y: 244, width: 14, height: 82 },
      { x: 240, y: 286, width: 14, height: 64 },
      { x: 300, y: 118, width: 14, height: 108 },
      { x: 300, y: 212, width: 72, height: 14 },
      { x: 472, y: 146, width: 104, height: 14 },
      { x: 562, y: 160, width: 14, height: 78 },
      { x: 472, y: 294, width: 14, height: 82 },
      { x: 486, y: 362, width: 92, height: 14 },
      { x: 618, y: 224, width: 74, height: 14 }
    ],
    lake: { x: 392, y: 146, rx: 48, ry: 24 },
    riverPoints: [
      { x: 398, y: 0 }, { x: 395, y: 50 }, { x: 392, y: 100 }, { x: 392, y: 146 },
      { x: 390, y: 192 }, { x: 390, y: 238 }, { x: 392, y: 286 }, { x: 392, y: 334 },
      { x: 392, y: 382 }, { x: 392, y: 430 }, { x: 392, y: 480 }
    ],
    bridges: [
      { x: 362, y: 256, width: 58, height: 30 }
    ],
    pathPoints: [
      { x: 76, y: 404 }, { x: 185, y: 374 }, { x: 192, y: 280 },
      { x: 282, y: 274 }, { x: 392, y: 270 }, { x: 518, y: 268 },
      { x: 610, y: 190 }, { x: 678, y: 296 }
    ],
    relics: [
      { x: 190, y: 280, radius: 13 },
      { x: 516, y: 212, radius: 13 },
      { x: 678, y: 296, radius: 13 }
    ],
    landmarks: [
      { id: "hut", type: "hut", name: "Ruins Camp", x: 78, y: 360, radius: 40, points: 50 },
      { id: "sign", type: "sign", name: "Ruin Signboard", x: 162, y: 396, radius: 34, points: 35 },
      { id: "arch", type: "arch", name: "Ruined Gate", x: 204, y: 192, radius: 42, points: 70 },
      { id: "bridge", type: "label", name: "Stone Crossing", x: 392, y: 270, radius: 44, points: 55 },
      { id: "treasure1", type: "treasure", name: "Sunken Vault", x: 518, y: 326, radius: 36, points: 110 },
      { id: "shrine", type: "shrine", name: "Mossy Statue", x: 518, y: 118, radius: 40, points: 85 },
      { id: "treasure2", type: "treasure", name: "Hidden Crypt", x: 668, y: 354, radius: 36, points: 120 },
      { id: "pond", type: "label", name: "Ancient Well", x: 392, y: 146, radius: 66, points: 45 }
    ],
    hazards: [
      { type: "guard", x1: 274, y1: 312, x2: 274, y2: 400, radius: 13, speed: 1.5 },
      { type: "guard", x1: 454, y1: 256, x2: 590, y2: 256, radius: 13, speed: 1.6 },
      { type: "boulder", x1: 596, y1: 300, x2: 716, y2: 300, radius: 13, speed: 2.0 }
    ]
  },

  // ---------- LEVEL 3: THE EMBER HIGHLANDS ----------
  {
    subtitle: "Level 3 · Expert Highland Maze",
    title: "The Ember Highlands",
    revealRadius: 72,
    timeLimit: 150, // 2:30 countdown
    fogColor: "rgba(18, 16, 22, 0.94)",
    start: { x: 68, y: 244 },
    theme: {
      groundA: "#8d7e70",
      groundB: "#a18e78",
      groundC: "#75675a",
      waterEdge: "#5e463a",
      waterBorder: "#8c3522",
      waterMain: "#c95a2b",
      waterLight: "#f09d42",
      pathEdge: "rgba(56, 42, 34, 0.6)",
      pathMain: "#c7b299",
      wallMain: "#524c4c",
      wallTop: "#787070",
      wallStroke: "#2b2626",
      treeDark: "#3e4d3a",
      treeLight: "#51634c",
      mountainLit: "#665c58",
      mountainShade: "#423a37"
    },
    mountains: [
      { x: 90, y: 108, width: 118, height: 90, snow: true },
      { x: 162, y: 118, width: 92, height: 70, snow: false },
      { x: 690, y: 108, width: 124, height: 92, snow: true },
      { x: 620, y: 118, width: 90, height: 68, snow: false },
      { x: 112, y: 432, width: 106, height: 72, snow: false }
    ],
    pineTrees: [
      { x: 52, y: 148, size: 17 }, { x: 146, y: 312, size: 19 }, { x: 186, y: 342, size: 18 },
      { x: 742, y: 194, size: 20 }, { x: 746, y: 298, size: 19 }, { x: 716, y: 404, size: 21 },
      { x: 472, y: 92, size: 18 }, { x: 542, y: 418, size: 18 }
    ],
    oakTrees: [
      { x: 244, y: 126, size: 13 }, { x: 616, y: 368, size: 14 }
    ],
    rocks: [
      { x: 138, y: 196, r: 11 }, { x: 160, y: 206, r: 7 }, { x: 218, y: 286, r: 11 },
      { x: 240, y: 294, r: 7 }, { x: 326, y: 158, r: 10 }, { x: 348, y: 168, r: 7 },
      { x: 468, y: 266, r: 10 }, { x: 490, y: 274, r: 7 }, { x: 598, y: 212, r: 11 },
      { x: 622, y: 222, r: 7 }, { x: 526, y: 356, r: 10 }, { x: 696, y: 266, r: 10 },
      { x: 324, y: 396, r: 10 }, { x: 272, y: 414, r: 8 }
    ],
    // Dense obsidian walls with narrow winding passes
    walls: [
      { x: 124, y: 150, width: 14, height: 108 },
      { x: 124, y: 286, width: 88, height: 14 },
      { x: 212, y: 164, width: 82, height: 14 },
      { x: 280, y: 178, width: 14, height: 84 },
      { x: 212, y: 340, width: 118, height: 14 },
      { x: 454, y: 126, width: 14, height: 96 },
      { x: 468, y: 208, width: 86, height: 14 },
      { x: 540, y: 222, width: 14, height: 92 },
      { x: 454, y: 300, width: 14, height: 86 },
      { x: 618, y: 160, width: 14, height: 92 },
      { x: 618, y: 294, width: 76, height: 14 }
    ],
    lake: { x: 392, y: 244, rx: 40, ry: 22 },
    riverPoints: [
      { x: 392, y: 0 }, { x: 392, y: 48 }, { x: 392, y: 96 }, { x: 392, y: 144 },
      { x: 392, y: 192 }, { x: 392, y: 244 }, { x: 392, y: 296 }, { x: 392, y: 344 },
      { x: 392, y: 392 }, { x: 392, y: 440 }, { x: 392, y: 480 }
    ],
    // Two narrow bridges crossing the lava gorge
    bridges: [
      { x: 362, y: 132, width: 58, height: 28 },
      { x: 362, y: 344, width: 58, height: 28 }
    ],
    pathPoints: [
      { x: 68, y: 244 }, { x: 174, y: 216 }, { x: 248, y: 112 },
      { x: 392, y: 146 }, { x: 520, y: 152 }, { x: 590, y: 266 },
      { x: 678, y: 236 }, { x: 678, y: 360 }
    ],
    relics: [
      { x: 254, y: 222, radius: 13 },
      { x: 504, y: 168, radius: 13 },
      { x: 678, y: 360, radius: 13 }
    ],
    landmarks: [
      { id: "hut", type: "hut", name: "Highland Outpost", x: 70, y: 204, radius: 38, points: 60 },
      { id: "sign", type: "sign", name: "Warning Sign", x: 162, y: 266, radius: 34, points: 40 },
      { id: "arch", type: "arch", name: "Basalt Arch", x: 248, y: 116, radius: 38, points: 75 },
      { id: "bridge1", type: "label", name: "North Bridge", x: 392, y: 146, radius: 44, points: 60 },
      { id: "bridge2", type: "label", name: "South Bridge", x: 392, y: 358, radius: 44, points: 60 },
      { id: "shrine", type: "shrine", name: "Ash Shrine", x: 504, y: 258, radius: 38, points: 95 },
      { id: "treasure1", type: "treasure", name: "Ember Vault", x: 676, y: 236, radius: 36, points: 130 },
      { id: "treasure2", type: "treasure", name: "Summit Beacon", x: 676, y: 382, radius: 36, points: 150 }
    ],
    hazards: [
      { type: "guard", x1: 170, y1: 184, x2: 170, y2: 266, radius: 13, speed: 1.8 },
      { type: "boulder", x1: 224, y1: 314, x2: 334, y2: 314, radius: 14, speed: 2.3 },
      { type: "guard", x1: 492, y1: 176, x2: 592, y2: 176, radius: 13, speed: 1.9 },
      { type: "boulder", x1: 586, y1: 344, x2: 704, y2: 344, radius: 14, speed: 2.4 }
    ]
  }
];

// Helper to get the active level object
function getLevel() {
  return LEVELS[currentLevelIndex];
}

// ------------------------------------------------------------
// 4. Setup and reset helpers
// ------------------------------------------------------------

function loadLevel(index) {
  currentLevelIndex = index;
  stopLoops();
  isRunning = false;
  isPaused = false;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  resumeBtn.disabled = true;
  nextLevelBtn.hidden = true;

  const level = getLevel();
  levelSubtitle.textContent = level.subtitle;
  levelTitle.textContent = level.title;

  for (let i = 0; i < levelBtns.length; i++) {
    levelBtns[i].classList.toggle("active", i === index);
  }

  resetGameData();
  drawScene();
}

function resetGameData() {
  const level = getLevel();

  player.x = level.start.x;
  player.y = level.start.y;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.walkCycle = 0;
  isComplete = false;
  isLost = false;
  timeRemaining = level.timeLimit;

  // Fresh copy of relics for the current level
  relics = level.relics.map(function (r) {
    return { x: r.x, y: r.y, radius: r.radius, collected: false };
  });

  // Fresh copy of landmarks for the current level
  discoveryPoints = 0;
  discoveryMessage = "";
  discoveryTimer = 0;
  particles = [];
  floatingTexts = [];
  animTime = 0;

  landmarks = level.landmarks.map(function (l) {
    return {
      id: l.id,
      type: l.type,
      name: l.name,
      x: l.x,
      y: l.y,
      radius: l.radius,
      points: l.points,
      discovered: false
    };
  });

  // Fresh copy of moving blockers (patrol guards & rolling rocks)
  hitCooldown = 0;
  hazards = (level.hazards || []).map(function (h) {
    return {
      type: h.type,
      x1: h.x1,
      y1: h.y1,
      x2: h.x2,
      y2: h.y2,
      x: h.x1,
      y: h.y1,
      radius: h.radius,
      speed: h.speed,
      dir: 1,
      angle: 0
    };
  });

  for (const key in keysPressed) {
    delete keysPressed[key];
  }

  resetFog();
  updateInfoBar();
}

// Fill the offscreen fog canvas with dark unexplored mist and reveal the start
function resetFog() {
  const level = getLevel();
  exploredCells.clear();
  explorationPercent = 0;

  fogCtx.globalCompositeOperation = "source-over";
  fogCtx.clearRect(0, 0, fogCanvas.width, fogCanvas.height);
  fogCtx.fillStyle = level.fogColor;
  fogCtx.fillRect(0, 0, fogCanvas.width, fogCanvas.height);

  // Reveal the starting area around the explorer (without awarding points yet)
  revealFog(player.x, player.y, level.revealRadius, false);
}

// Mark every grid cell whose center is inside the player's reveal radius.
// Awards points only for cells that have never been visited before.
function markExploredCells(x, y, radius, awardPoints = true) {
  const effectiveRadius = radius * 0.95;

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const key = col + "," + row;
      if (exploredCells.has(key)) {
        continue;
      }

      const cellCenterX = col * CELL_SIZE + CELL_SIZE / 2;
      const cellCenterY = row * CELL_SIZE + CELL_SIZE / 2;
      const distance = Math.hypot(x - cellCenterX, y - cellCenterY);

      if (distance <= effectiveRadius) {
        exploredCells.add(key);
        if (awardPoints) {
          discoveryPoints += AREA_EXPLORE_POINTS;
          spawnParticles(cellCenterX, cellCenterY, "#f5d782", 4);
        }
      }
    }
  }

  explorationPercent = Math.round((exploredCells.size / TOTAL_CELLS) * 100);
}

// Permanently erase a soft circular area of fog around (x, y)
function revealFog(x, y, radius, awardPoints = true) {
  fogCtx.save();
  fogCtx.globalCompositeOperation = "destination-out";

  const gradient = fogCtx.createRadialGradient(x, y, radius * 0.45, x, y, radius);
  gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
  gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

  fogCtx.fillStyle = gradient;
  fogCtx.beginPath();
  fogCtx.arc(x, y, radius, 0, Math.PI * 2);
  fogCtx.fill();
  fogCtx.restore();

  markExploredCells(x, y, radius, awardPoints);
}

function countCollectedRelics() {
  let count = 0;
  for (let i = 0; i < relics.length; i++) {
    if (relics[i].collected) {
      count++;
    }
  }
  return count;
}

function formatTime(seconds) {
  if (seconds === null) {
    return "∞";
  }
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins + ":" + (secs < 10 ? "0" : "") + secs;
}

function updateInfoBar() {
  const collected = countCollectedRelics();
  levelBadge.textContent = (currentLevelIndex + 1) + " / " + LEVELS.length;
  percentText.textContent = explorationPercent + "%";
  progressFill.style.width = explorationPercent + "%";
  scoreText.textContent = collected + " / " + relics.length;
  pointsText.textContent = discoveryPoints;

  // Display the timer readout only during Level 2
  const showTimer = currentLevelIndex === 1;
  timeItem.hidden = !showTimer;
  if (showTimer) {
    timeText.textContent = formatTime(timeRemaining);
  }

  if (isComplete) {
    statusText.textContent = "Complete!";
  } else if (isLost) {
    statusText.textContent = "Time's Up!";
  } else if (isPaused) {
    statusText.textContent = "Paused";
  } else if (isRunning) {
    statusText.textContent = "Exploring";
  } else {
    statusText.textContent = "Ready";
  }
}

function stopLoops() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }

  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

// ------------------------------------------------------------
// 5. Button actions (Start, Pause, Resume, and Restart)
// ------------------------------------------------------------

function startCountdownTimer() {
  if (timeRemaining === null || timerId !== null) {
    return;
  }

  timerId = setInterval(function () {
    timeRemaining--;
    if (timeRemaining <= 0) {
      timeRemaining = 0;
      isRunning = false;
      isPaused = false;
      isLost = true;
      startBtn.disabled = false;
      pauseBtn.disabled = true;
      resumeBtn.disabled = true;
      stopLoops();
      playLoseSound();
      updateInfoBar();
      drawScene();
      return;
    }
    updateInfoBar();
  }, 1000);
}

function startGame() {
  if (isRunning) {
    return;
  }

  if (isComplete || isLost) {
    resetGameData();
  }

  isRunning = true;
  isPaused = false;
  startBtn.disabled = true;
  pauseBtn.disabled = false;
  resumeBtn.disabled = true;
  updateInfoBar();

  startCountdownTimer();
  gameLoop();
}

function pauseGame() {
  if (!isRunning || isPaused) {
    return;
  }

  isPaused = true;
  stopLoops();
  pauseBtn.disabled = true;
  resumeBtn.disabled = false;
  updateInfoBar();
  drawScene();
}

function resumeGame() {
  if (!isRunning || !isPaused) {
    return;
  }

  isPaused = false;
  pauseBtn.disabled = false;
  resumeBtn.disabled = true;
  updateInfoBar();
  startCountdownTimer();
  gameLoop();
}

function restartGame() {
  stopLoops();
  isRunning = false;
  isPaused = false;
  startBtn.disabled = false;
  pauseBtn.disabled = true;
  resumeBtn.disabled = true;
  nextLevelBtn.hidden = true;

  resetGameData();
  drawScene();
}

// ------------------------------------------------------------
// 5b. Simple Web Audio sound effects (no external audio files)
// ------------------------------------------------------------

function playTone(frequency, duration, delay, type, volume) {
  if (!soundEnabled) {
    return;
  }

  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
    }

    const now = audioCtx.currentTime + (delay || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + duration);
  } catch (err) {
    // Ignore audio errors so the game always runs smoothly
  }
}

function playDiscoverySound() {
  playTone(523.25, 0.14, 0, "triangle", 0.08);
  playTone(659.25, 0.22, 0.1, "triangle", 0.08);
}

function playWinSound() {
  playTone(523.25, 0.16, 0, "triangle", 0.09);
  playTone(659.25, 0.16, 0.12, "triangle", 0.09);
  playTone(783.99, 0.16, 0.24, "triangle", 0.09);
  playTone(1046.5, 0.35, 0.36, "triangle", 0.10);
}

function playLoseSound() {
  playTone(329.63, 0.22, 0, "sawtooth", 0.06);
  playTone(261.63, 0.35, 0.18, "sawtooth", 0.06);
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = soundEnabled ? "Sound: On" : "Sound: Off";
}

// ------------------------------------------------------------
// 6. Game update logic (smooth movement, collision, discoveries)
// ------------------------------------------------------------

function updateGame() {
  if (!isRunning || isPaused) {
    return;
  }

  animTime += 0.05;
  updateEffects();

  const level = getLevel();
  let inputX = 0;
  let inputY = 0;

  if (keysPressed["arrowup"] || keysPressed["w"]) inputY -= 1;
  if (keysPressed["arrowdown"] || keysPressed["s"]) inputY += 1;
  if (keysPressed["arrowleft"] || keysPressed["a"]) inputX -= 1;
  if (keysPressed["arrowright"] || keysPressed["d"]) inputX += 1;

  if (inputX !== 0 && inputY !== 0) {
    const diagonalScale = Math.SQRT1_2;
    inputX *= diagonalScale;
    inputY *= diagonalScale;
  }

  if (inputX !== 0 || inputY !== 0) {
    player.vx += (inputX * player.speed - player.vx) * player.accel;
    player.vy += (inputY * player.speed - player.vy) * player.accel;
  } else {
    player.vx *= player.friction;
    player.vy *= player.friction;
    if (Math.abs(player.vx) < 0.05) player.vx = 0;
    if (Math.abs(player.vy) < 0.05) player.vy = 0;
  }

  if (player.vx < -0.1) player.facing = -1;
  else if (player.vx > 0.1) player.facing = 1;

  const moveSpeed = Math.hypot(player.vx, player.vy);
  player.walkCycle = moveSpeed > 0.2 ? player.walkCycle + 0.08 * moveSpeed : 0;

  // Axis-separated collision so the player slides smoothly along obstacles
  const borderPadding = 10;
  const minX = borderPadding + player.size;
  const maxX = canvas.width - borderPadding - player.size;
  const minY = borderPadding + player.size + 6;
  const maxY = canvas.height - borderPadding - player.size;

  const nextX = Math.max(minX, Math.min(maxX, player.x + player.vx));
  if (!collidesWithObstacle(nextX, player.y)) {
    player.x = nextX;
  } else {
    player.vx = 0;
  }

  const nextY = Math.max(minY, Math.min(maxY, player.y + player.vy));
  if (!collidesWithObstacle(player.x, nextY)) {
    player.y = nextY;
  } else {
    player.vy = 0;
  }

  revealFog(player.x, player.y, level.revealRadius, true);
  updateInfoBar();

  // Check relic collection
  for (let i = 0; i < relics.length; i++) {
    const relic = relics[i];
    if (relic.collected) continue;

    if (Math.hypot(player.x - relic.x, player.y - relic.y) < player.size + relic.radius) {
      relic.collected = true;
      discoveryPoints += 25;
      spawnParticles(relic.x, relic.y, "#f0b429", 14);
      spawnFloatingText(relic.x, relic.y - 12, "+25", "#ffe082");
      showDiscoveryMessage("Relic Found! (+25 pts)");
      playDiscoverySound();
      updateInfoBar();
    }
  }

  // Check special landmark discoveries (no duplicates)
  for (let i = 0; i < landmarks.length; i++) {
    const landmark = landmarks[i];
    if (landmark.discovered) continue;

    if (Math.hypot(player.x - landmark.x, player.y - landmark.y) <= landmark.radius + player.size * 0.5) {
      landmark.discovered = true;
      discoveryPoints += landmark.points;
      spawnParticles(landmark.x, landmark.y, "#fff0a6", 18);
      spawnFloatingText(landmark.x, landmark.y - 18, "+" + landmark.points, "#ffd166");
      showDiscoveryMessage("Discovered: " + landmark.name + " (+" + landmark.points + " pts)");
      playDiscoverySound();
      updateInfoBar();
    }
  }

  if (discoveryTimer > 0) {
    discoveryTimer--;
  }

  // Update moving blockers (patrol guards & rolling rocks) and check collisions
  if (hitCooldown > 0) {
    hitCooldown--;
  }

  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    const targetX = h.dir === 1 ? h.x2 : h.x1;
    const targetY = h.dir === 1 ? h.y2 : h.y1;
    const dx = targetX - h.x;
    const dy = targetY - h.y;
    const dist = Math.hypot(dx, dy);

    if (dist <= h.speed) {
      h.x = targetX;
      h.y = targetY;
      h.dir *= -1;
    } else {
      h.x += (dx / dist) * h.speed;
      h.y += (dy / dist) * h.speed;
    }

    if (h.type === "boulder") {
      h.angle += 0.14 * h.dir;
    }

    // Push player back to start if they collide with a moving blocker
    if (hitCooldown === 0 && Math.hypot(player.x - h.x, player.y - h.y) < player.size * 0.72 + h.radius) {
      player.x = level.start.x;
      player.y = level.start.y;
      player.vx = 0;
      player.vy = 0;
      hitCooldown = 45;
      discoveryPoints = Math.max(0, discoveryPoints - 10);
      const label = h.type === "guard" ? "Patrol Guard" : "Rolling Rock";
      showDiscoveryMessage("Avoid the " + label + "! (-10 pts)");
      playLoseSound();
      updateInfoBar();
    }
  }

  // Finish the level when 100% of the map is explored
  if (explorationPercent >= 100) {
    explorationPercent = 100;
    fogCtx.clearRect(0, 0, fogCanvas.width, fogCanvas.height);
    isRunning = false;
    isPaused = false;
    isComplete = true;
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    resumeBtn.disabled = true;
    nextLevelBtn.hidden = currentLevelIndex >= LEVELS.length - 1;
    stopLoops();
    playWinSound();
    updateInfoBar();
  }
}

// ------------------------------------------------------------
// 6b. Collision detection helpers
// ------------------------------------------------------------

function circleHitsRect(cx, cy, radius, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

function isPointInWater(x, y, radius) {
  const level = getLevel();

  // Allow walking safely across any wooden bridge in the current level
  for (let i = 0; i < level.bridges.length; i++) {
    const b = level.bridges[i];
    if (x >= b.x && x <= b.x + b.width && y >= b.y - 4 && y <= b.y + b.height + 4) {
      return false;
    }
  }

  // Check lake ellipse
  const lake = level.lake;
  const lakeDx = (x - lake.x) / (lake.rx + radius * 0.5);
  const lakeDy = (y - lake.y) / (lake.ry + radius * 0.5);
  if (lakeDx * lakeDx + lakeDy * lakeDy < 1) {
    return true;
  }

  // Check river centerline points
  const riverHalfWidth = 17 + radius * 0.45;
  for (let i = 0; i < level.riverPoints.length; i++) {
    const p = level.riverPoints[i];
    if (Math.hypot(x - p.x, y - p.y) < riverHalfWidth) {
      return true;
    }
  }

  return false;
}

function collidesWithObstacle(x, y) {
  const level = getLevel();
  const hitRadius = player.size * 0.7;

  for (let i = 0; i < level.pineTrees.length; i++) {
    const t = level.pineTrees[i];
    if (Math.hypot(x - t.x, y - (t.y + t.size * 0.25)) < hitRadius + 8) return true;
  }

  for (let i = 0; i < level.oakTrees.length; i++) {
    const t = level.oakTrees[i];
    if (Math.hypot(x - t.x, y - (t.y + t.size * 0.3)) < hitRadius + 9) return true;
  }

  for (let i = 0; i < level.rocks.length; i++) {
    const rock = level.rocks[i];
    if (Math.hypot(x - rock.x, y - rock.y) < hitRadius + rock.r * 0.85) return true;
  }

  for (let i = 0; i < level.walls.length; i++) {
    if (circleHitsRect(x, y, hitRadius, level.walls[i])) return true;
  }

  if (isPointInWater(x, y, hitRadius)) return true;

  return false;
}

// ------------------------------------------------------------
// 7. Environment drawing functions (driven by active level)
// ------------------------------------------------------------

function drawTerrain() {
  const t = getLevel().theme;

  const groundGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  groundGradient.addColorStop(0, t.groundA);
  groundGradient.addColorStop(0.5, t.groundB);
  groundGradient.addColorStop(1, t.groundC);
  ctx.fillStyle = groundGradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle parchment map grid matching exploration cells
  ctx.strokeStyle = "rgba(92, 74, 46, 0.10)";
  ctx.lineWidth = 1;
  for (let x = CELL_SIZE; x < canvas.width; x += CELL_SIZE) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = CELL_SIZE; y < canvas.height; y += CELL_SIZE) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
}

function traceRiverPath(points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
}

function drawRiverAndLake() {
  const level = getLevel();
  const t = level.theme;
  const lake = level.lake;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  traceRiverPath(level.riverPoints);
  ctx.strokeStyle = t.waterEdge;
  ctx.lineWidth = 50;
  ctx.stroke();

  traceRiverPath(level.riverPoints);
  ctx.strokeStyle = t.waterBorder;
  ctx.lineWidth = 40;
  ctx.stroke();

  traceRiverPath(level.riverPoints);
  ctx.strokeStyle = t.waterMain;
  ctx.lineWidth = 32;
  ctx.stroke();

  traceRiverPath(level.riverPoints);
  ctx.strokeStyle = t.waterLight;
  ctx.lineWidth = 12;
  ctx.stroke();

  // Lake
  ctx.fillStyle = t.waterEdge;
  ctx.beginPath();
  ctx.ellipse(lake.x, lake.y, lake.rx + 7, lake.ry + 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = t.waterMain;
  ctx.strokeStyle = t.waterBorder;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(lake.x, lake.y, lake.rx, lake.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawPaths() {
  const level = getLevel();
  const t = level.theme;
  const pts = level.pathPoints;
  if (!pts || pts.length < 2) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.strokeStyle = t.pathEdge;
  ctx.lineWidth = 26;
  ctx.stroke();

  ctx.strokeStyle = t.pathMain;
  ctx.lineWidth = 20;
  ctx.stroke();

  ctx.strokeStyle = "rgba(110, 82, 44, 0.45)";
  ctx.lineWidth = 2.2;
  ctx.setLineDash([7, 8]);
  ctx.stroke();
  ctx.restore();
}

function drawBridges() {
  const bridges = getLevel().bridges;
  for (let i = 0; i < bridges.length; i++) {
    const b = bridges[i];
    ctx.save();
    ctx.fillStyle = "rgba(25, 25, 25, 0.3)";
    ctx.fillRect(b.x, b.y + 4, b.width, b.height);

    ctx.fillStyle = "#9c6d3f";
    ctx.strokeStyle = "#5c3d1e";
    ctx.lineWidth = 2;
    ctx.fillRect(b.x, b.y, b.width, b.height);
    ctx.strokeRect(b.x, b.y, b.width, b.height);

    ctx.strokeStyle = "#6e4924";
    ctx.lineWidth = 1.5;
    for (let x = b.x + 10; x < b.x + b.width; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, b.y);
      ctx.lineTo(x, b.y + b.height);
      ctx.stroke();
    }

    ctx.fillStyle = "#7a512a";
    ctx.fillRect(b.x - 2, b.y - 3, b.width + 4, 5);
    ctx.fillRect(b.x - 2, b.y + b.height - 2, b.width + 4, 5);
    ctx.restore();
  }
}

function drawMountains() {
  const level = getLevel();
  const t = level.theme;

  for (let i = 0; i < level.mountains.length; i++) {
    const m = level.mountains[i];
    const leftX = m.x - m.width / 2;
    const rightX = m.x + m.width / 2;
    const topY = m.y - m.height;

    ctx.fillStyle = "rgba(40, 34, 24, 0.2)";
    ctx.beginPath();
    ctx.ellipse(m.x + 8, m.y + 4, m.width * 0.48, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.mountainLit;
    ctx.beginPath();
    ctx.moveTo(m.x, topY);
    ctx.lineTo(leftX, m.y);
    ctx.lineTo(m.x, m.y);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.mountainShade;
    ctx.beginPath();
    ctx.moveTo(m.x, topY);
    ctx.lineTo(m.x, m.y);
    ctx.lineTo(rightX, m.y);
    ctx.closePath();
    ctx.fill();

    if (m.snow) {
      const capY = topY + m.height * 0.34;
      ctx.fillStyle = "#f4f1ea";
      ctx.beginPath();
      ctx.moveTo(m.x, topY);
      ctx.lineTo(m.x - m.width * 0.17, capY);
      ctx.lineTo(m.x + m.width * 0.17, capY - 2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawRocks() {
  const rocks = getLevel().rocks;
  for (let i = 0; i < rocks.length; i++) {
    const rock = rocks[i];
    ctx.fillStyle = "rgba(40, 36, 28, 0.22)";
    ctx.beginPath();
    ctx.ellipse(rock.x + 2, rock.y + rock.r * 0.5, rock.r * 1.1, rock.r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8a857a";
    ctx.strokeStyle = "#59554d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.72, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawWalls() {
  const level = getLevel();
  const t = level.theme;
  for (let i = 0; i < level.walls.length; i++) {
    const w = level.walls[i];
    ctx.fillStyle = "rgba(30, 26, 20, 0.26)";
    ctx.fillRect(w.x + 3, w.y + 4, w.width, w.height);

    ctx.fillStyle = t.wallMain;
    ctx.strokeStyle = t.wallStroke;
    ctx.lineWidth = 1.8;
    ctx.fillRect(w.x, w.y, w.width, w.height);
    ctx.strokeRect(w.x, w.y, w.width, w.height);

    ctx.fillStyle = t.wallTop;
    ctx.fillRect(w.x + 2, w.y + 2, w.width - 4, 4);
  }
}

function drawForests() {
  const level = getLevel();
  const t = level.theme;

  for (let i = 0; i < level.pineTrees.length; i++) {
    const tree = level.pineTrees[i];
    ctx.fillStyle = "rgba(30, 42, 24, 0.24)";
    ctx.beginPath();
    ctx.ellipse(tree.x + 3, tree.y + tree.size * 0.58, tree.size * 0.6, tree.size * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#6b4728";
    ctx.fillRect(tree.x - 3, tree.y + tree.size * 0.32, 6, tree.size * 0.28);

    ctx.fillStyle = t.treeDark;
    ctx.beginPath();
    ctx.moveTo(tree.x, tree.y - tree.size * 0.35);
    ctx.lineTo(tree.x - tree.size * 0.72, tree.y + tree.size * 0.38);
    ctx.lineTo(tree.x + tree.size * 0.72, tree.y + tree.size * 0.38);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = t.treeLight;
    ctx.beginPath();
    ctx.moveTo(tree.x, tree.y - tree.size * 0.95);
    ctx.lineTo(tree.x - tree.size * 0.56, tree.y - tree.size * 0.02);
    ctx.lineTo(tree.x + tree.size * 0.56, tree.y - tree.size * 0.02);
    ctx.closePath();
    ctx.fill();
  }

  for (let i = 0; i < level.oakTrees.length; i++) {
    const tree = level.oakTrees[i];
    ctx.fillStyle = "rgba(30, 42, 24, 0.24)";
    ctx.beginPath();
    ctx.ellipse(tree.x + 3, tree.y + tree.size * 0.85, tree.size * 0.78, tree.size * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#6b4728";
    ctx.fillRect(tree.x - 3, tree.y + tree.size * 0.15, 6, tree.size * 0.72);

    ctx.fillStyle = t.treeLight;
    ctx.strokeStyle = t.treeDark;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(tree.x, tree.y, tree.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function showDiscoveryMessage(message) {
  discoveryMessage = message;
  discoveryTimer = 170;
}

function drawDiscoveryMessage() {
  if (discoveryTimer <= 0 || !discoveryMessage) return;

  const alpha = discoveryTimer < 30 ? discoveryTimer / 30 : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = "bold 14px Georgia, serif";
  const textWidth = ctx.measureText(discoveryMessage).width;
  const boxWidth = Math.max(240, textWidth + 36);
  const boxHeight = 36;
  const x = (canvas.width - boxWidth) / 2;
  const y = 20;

  ctx.fillStyle = "rgba(44, 36, 25, 0.90)";
  ctx.strokeStyle = "#f0b429";
  ctx.lineWidth = 2;
  ctx.fillRect(x, y, boxWidth, boxHeight);
  ctx.strokeRect(x, y, boxWidth, boxHeight);

  ctx.fillStyle = "#fffaf0";
  ctx.textAlign = "center";
  ctx.fillText(discoveryMessage, canvas.width / 2, y + 23);
  ctx.restore();
}

function drawLandmarkLabel(text, x, y, discovered) {
  ctx.save();
  ctx.font = "bold 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillStyle = discovered ? "#f5d782" : "rgba(255, 250, 235, 0.85)";
  ctx.strokeStyle = "rgba(35, 28, 18, 0.85)";
  ctx.lineWidth = 3;
  const label = discovered ? "★ " + text : text;
  ctx.strokeText(label, x, y);
  ctx.fillText(label, x, y);
  ctx.restore();
}

function drawLandmarks() {
  for (let i = 0; i < landmarks.length; i++) {
    const l = landmarks[i];

    if (l.type === "hut") {
      ctx.fillStyle = "#c9a675";
      ctx.strokeStyle = "#5c3d1e";
      ctx.lineWidth = 1.6;
      ctx.fillRect(l.x - 14, l.y - 4, 28, 18);
      ctx.strokeRect(l.x - 14, l.y - 4, 28, 18);

      ctx.fillStyle = "#8c4a2f";
      ctx.beginPath();
      ctx.moveTo(l.x, l.y - 18);
      ctx.lineTo(l.x - 18, l.y - 2);
      ctx.lineTo(l.x + 18, l.y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#5c3d1e";
      ctx.fillRect(l.x - 4, l.y + 3, 8, 11);
      ctx.fillStyle = "#ffd97d";
      ctx.fillRect(l.x + 6, l.y + 2, 5, 5);
      drawLandmarkLabel(l.name, l.x, l.y + 28, l.discovered);
    } else if (l.type === "sign") {
      ctx.fillStyle = "#6b4728";
      ctx.fillRect(l.x - 2, l.y - 8, 4, 20);
      ctx.fillStyle = "#d9b782";
      ctx.strokeStyle = "#5c3d1e";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(l.x - 10, l.y - 12);
      ctx.lineTo(l.x + 12, l.y - 12);
      ctx.lineTo(l.x + 17, l.y - 6);
      ctx.lineTo(l.x + 12, l.y);
      ctx.lineTo(l.x - 10, l.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      drawLandmarkLabel(l.name, l.x, l.y + 24, l.discovered);
    } else if (l.type === "arch") {
      ctx.strokeStyle = "#7d766b";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(l.x, l.y + 10, 15, Math.PI, 0);
      ctx.stroke();
      ctx.strokeStyle = "#a8a196";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(l.x, l.y + 10, 17, Math.PI, 0);
      ctx.stroke();
      drawLandmarkLabel(l.name, l.x, l.y - 14, l.discovered);
    } else if (l.type === "treasure") {
      ctx.strokeStyle = "#b94a38";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(l.x - 9, l.y - 9);
      ctx.lineTo(l.x + 9, l.y + 9);
      ctx.moveTo(l.x + 9, l.y - 9);
      ctx.lineTo(l.x - 9, l.y + 9);
      ctx.stroke();
      ctx.fillStyle = "#b87a2e";
      ctx.strokeStyle = "#5c3a12";
      ctx.lineWidth = 1.5;
      ctx.fillRect(l.x + 10, l.y - 4, 14, 10);
      ctx.strokeRect(l.x + 10, l.y - 4, 14, 10);
      ctx.fillStyle = "#f0b429";
      ctx.fillRect(l.x + 15, l.y - 1, 4, 4);
      drawLandmarkLabel(l.name, l.x + 4, l.y + 24, l.discovered);
    } else if (l.type === "shrine") {
      ctx.fillStyle = "#cfc8ba";
      ctx.strokeStyle = "#5c564c";
      ctx.lineWidth = 1.6;
      ctx.fillRect(l.x - 10, l.y + 8, 20, 8);
      ctx.strokeRect(l.x - 10, l.y + 8, 20, 8);
      ctx.beginPath();
      ctx.moveTo(l.x - 6, l.y + 8);
      ctx.lineTo(l.x - 4, l.y - 14);
      ctx.lineTo(l.x, l.y - 20);
      ctx.lineTo(l.x + 4, l.y - 14);
      ctx.lineTo(l.x + 6, l.y + 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f0b429";
      ctx.beginPath();
      ctx.arc(l.x, l.y - 6, 3, 0, Math.PI * 2);
      ctx.fill();
      drawLandmarkLabel(l.name, l.x, l.y + 30, l.discovered);
    } else {
      drawLandmarkLabel(l.name, l.x, l.y - 30, l.discovered);
    }
  }
}

// Draw moving blockers (patrol guards and rolling rocks)
function drawHazards() {
  for (let i = 0; i < hazards.length; i++) {
    const h = hazards[i];
    ctx.save();
    ctx.translate(h.x, h.y);

    // Subtle warning shadow underneath
    ctx.fillStyle = "rgba(185, 56, 42, 0.25)";
    ctx.beginPath();
    ctx.ellipse(0, h.radius * 0.65, h.radius * 1.15, h.radius * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    if (h.type === "guard") {
      // Sentry body / cloak
      ctx.fillStyle = "#3f4a5c";
      ctx.strokeStyle = "#1c222b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 2, h.radius * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Helmet
      ctx.fillStyle = "#9aa3ad";
      ctx.beginPath();
      ctx.arc(0, -6, h.radius * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Red guard plume
      ctx.fillStyle = "#c0392b";
      ctx.beginPath();
      ctx.arc(0, -12, 4, 0, Math.PI * 2);
      ctx.fill();

      // Small spear
      ctx.strokeStyle = "#6b4728";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(h.radius * 0.8, 10);
      ctx.lineTo(h.radius * 0.8, -14);
      ctx.stroke();
    } else {
      // Rolling boulder with rotating crack lines
      ctx.rotate(h.angle);
      ctx.fillStyle = "#6e655b";
      ctx.strokeStyle = "#38322c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "#474038";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-h.radius * 0.5, -h.radius * 0.3);
      ctx.lineTo(h.radius * 0.2, h.radius * 0.1);
      ctx.lineTo(h.radius * 0.55, h.radius * 0.45);
      ctx.stroke();
    }

    ctx.restore();
  }
}

// ------------------------------------------------------------
// 7b. Smooth visual effects (sparkles & floating score popups)
// ------------------------------------------------------------

function spawnParticles(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const speed = 1.0 + Math.random() * 2.2;
    particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      size: 2.2 + Math.random() * 2.2,
      color: color
    });
  }
}

function spawnFloatingText(x, y, text, color) {
  floatingTexts.push({
    x: x,
    y: y,
    text: text,
    color: color,
    life: 1
  });
}

function updateEffects() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.94;
    p.vy *= 0.94;
    p.life -= 0.032;
    if (p.life <= 0) {
      particles.splice(i, 1);
    }
  }

  for (let i = floatingTexts.length - 1; i >= 0; i--) {
    const f = floatingTexts[i];
    f.y -= 0.7;
    f.life -= 0.022;
    if (f.life <= 0) {
      floatingTexts.splice(i, 1);
    }
  }
}

function drawEffects() {
  for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (let i = 0; i < floatingTexts.length; i++) {
    const f = floatingTexts[i];
    ctx.save();
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.strokeStyle = "rgba(35, 26, 16, 0.85)";
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawRelics() {
  const pulse = Math.sin(animTime * 2) * 2.5;
  for (let i = 0; i < relics.length; i++) {
    const relic = relics[i];
    if (relic.collected) continue;

    ctx.save();
    ctx.translate(relic.x, relic.y);
    ctx.strokeStyle = "rgba(240, 180, 41, 0.75)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, relic.radius + 5 + pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#f0b429";
    ctx.strokeStyle = "#7a4e0b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -relic.radius);
    ctx.lineTo(relic.radius, 0);
    ctx.lineTo(0, relic.radius);
    ctx.lineTo(-relic.radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawPlayer() {
  const s = player.size;
  const bob = player.walkCycle > 0 ? Math.abs(Math.sin(player.walkCycle)) * 2.5 : 0;
  const footSwing = player.walkCycle > 0 ? Math.sin(player.walkCycle) * 4 : 0;

  ctx.save();
  ctx.translate(player.x, player.y);

  ctx.fillStyle = "rgba(255, 250, 235, 0.38)";
  ctx.strokeStyle = "rgba(255, 250, 235, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.72, s * 0.95, s * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.72, s * 0.65, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.scale(player.facing, 1);
  ctx.translate(0, -bob);

  ctx.fillStyle = "#3f2b1d";
  ctx.beginPath();
  ctx.ellipse(-4 - footSwing * 0.5, s * 0.62, 4, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(4 + footSwing * 0.5, s * 0.62, 4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#8c5a2b";
  ctx.strokeStyle = "#3e2612";
  ctx.lineWidth = 1.6;
  ctx.fillRect(-s * 0.68, -s * 0.12, s * 0.42, s * 0.62);
  ctx.strokeRect(-s * 0.68, -s * 0.12, s * 0.42, s * 0.62);

  ctx.fillStyle = "#c0392b";
  ctx.strokeStyle = "#4a1712";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-s * 0.42, s * 0.52);
  ctx.lineTo(-s * 0.34, -s * 0.18);
  ctx.lineTo(s * 0.34, -s * 0.18);
  ctx.lineTo(s * 0.46, s * 0.52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f0b429";
  ctx.fillRect(-s * 0.39, s * 0.18, s * 0.8, 3.5);

  ctx.fillStyle = "#f3cfa4";
  ctx.strokeStyle = "#5c3d24";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -s * 0.42, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#2c2419";
  ctx.beginPath();
  ctx.arc(s * 0.16, -s * 0.42, 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#6b4423";
  ctx.strokeStyle = "#3a2210";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.68, s * 0.62, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#7c5029";
  ctx.beginPath();
  ctx.arc(0, -s * 0.72, s * 0.34, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#f0b429";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-s * 0.32, -s * 0.72);
  ctx.lineTo(s * 0.32, -s * 0.72);
  ctx.stroke();

  ctx.restore();
}

function drawMapFrameAndCompass() {
  // Soft atmospheric vignette framing the illustrated map
  const vignette = ctx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, 240,
    canvas.width / 2, canvas.height / 2, 480
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(24, 18, 12, 0.30)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = "rgba(224, 179, 92, 0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  const cx = 56;
  const cy = canvas.height - 56;
  const r = 24;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = "rgba(244, 234, 210, 0.9)";
  ctx.strokeStyle = "#6c5132";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#b94a38";
  ctx.beginPath();
  ctx.moveTo(0, -r + 4);
  ctx.lineTo(-5, 0);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#4d3d29";
  ctx.beginPath();
  ctx.moveTo(0, r - 4);
  ctx.lineTo(-5, 0);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#2c2419";
  ctx.font = "bold 10px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", 0, -r - 4);
  ctx.restore();
}

function drawOverlayMessage(title, subtitle) {
  const boxWidth = 440;
  const boxHeight = 96;
  const x = (canvas.width - boxWidth) / 2;
  const y = (canvas.height - boxHeight) / 2;

  ctx.save();
  ctx.fillStyle = "rgba(44, 36, 25, 0.88)";
  ctx.strokeStyle = "#e0b35c";
  ctx.lineWidth = 3;
  ctx.fillRect(x, y, boxWidth, boxHeight);
  ctx.strokeRect(x, y, boxWidth, boxHeight);

  ctx.fillStyle = "#fffaf0";
  ctx.font = "bold 23px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(title, canvas.width / 2, y + 40);

  ctx.fillStyle = "#f4ead2";
  ctx.font = "15px Arial, sans-serif";
  ctx.fillText(subtitle, canvas.width / 2, y + 70);
  ctx.restore();
}

function drawScene() {
  const level = getLevel();
  drawTerrain();
  drawRiverAndLake();
  drawPaths();
  drawBridges();
  drawMountains();
  drawRocks();
  drawWalls();
  drawForests();
  drawLandmarks();
  drawRelics();
  drawHazards();
  ctx.drawImage(fogCanvas, 0, 0);
  drawEffects();
  drawPlayer();
  drawMapFrameAndCompass();
  drawDiscoveryMessage();

  if (isComplete) {
    if (currentLevelIndex < LEVELS.length - 1) {
      const nextNum = currentLevelIndex + 2;
      drawOverlayMessage(
        "Level " + (currentLevelIndex + 1) + " Complete! (100%)",
        "Score: " + discoveryPoints + " · Click Next Level for Level " + nextNum + "!"
      );
    } else {
      drawOverlayMessage(
        "Final Victory! All Levels Complete",
        "Amazing Explorer! Final Score: " + discoveryPoints + " · Press Restart to replay."
      );
    }
  } else if (isLost) {
    drawOverlayMessage(
      "Time's Up! You Lost",
      "Explored " + explorationPercent + "% · Score: " + discoveryPoints + " · Press Restart."
    );
  } else if (isPaused) {
    drawOverlayMessage("Paused", "Press Resume to continue exploring.");
  } else if (!isRunning) {
    drawOverlayMessage(level.title, "Press Start to explore freely at your own pace.");
  }
}

function gameLoop() {
  updateGame();
  drawScene();

  if (isRunning && !isPaused) {
    animationFrameId = requestAnimationFrame(gameLoop);
  }
}

// ------------------------------------------------------------
// 8. Event listeners
// ------------------------------------------------------------

startBtn.addEventListener("click", startGame);
pauseBtn.addEventListener("click", pauseGame);
resumeBtn.addEventListener("click", resumeGame);
restartBtn.addEventListener("click", restartGame);
nextLevelBtn.addEventListener("click", function () {
  if (currentLevelIndex < LEVELS.length - 1) {
    loadLevel(currentLevelIndex + 1);
  }
});
soundBtn.addEventListener("click", toggleSound);

for (let i = 0; i < levelBtns.length; i++) {
  levelBtns[i].addEventListener("click", function () {
    loadLevel(i);
  });
}

window.addEventListener("keydown", function (event) {
  const key = event.key.toLowerCase();
  if (isRunning && ["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
    event.preventDefault();
  }
  keysPressed[key] = true;
});

window.addEventListener("keyup", function (event) {
  keysPressed[event.key.toLowerCase()] = false;
});

window.addEventListener("blur", function () {
  for (const key in keysPressed) {
    delete keysPressed[key];
  }
});

// Mobile / touch directional pad controls
const touchButtons = document.querySelectorAll(".touch-btn");
for (let i = 0; i < touchButtons.length; i++) {
  const btn = touchButtons[i];
  const key = btn.dataset.key;

  const pressKey = function (event) {
    event.preventDefault();
    keysPressed[key] = true;
  };
  const releaseKey = function () {
    keysPressed[key] = false;
  };

  btn.addEventListener("pointerdown", pressKey);
  btn.addEventListener("pointerup", releaseKey);
  btn.addEventListener("pointerleave", releaseKey);
  btn.addEventListener("pointercancel", releaseKey);
}

// ------------------------------------------------------------
// 9. Initial render (start on Level 1)
// ------------------------------------------------------------
loadLevel(0);
