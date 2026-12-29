/*
  script.js
  Illustrated adventure map using plain JavaScript and the HTML5 Canvas 2D API.
  Draws forests, rocks, rivers, wooden bridges, winding paths, and mountains,
  with the entire playable map visible on one screen.
*/

// ------------------------------------------------------------
// 1. Grab references to HTML elements we need to update or listen to
// ------------------------------------------------------------
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const statusText = document.getElementById("statusText");
const percentText = document.getElementById("percentText");
const progressFill = document.getElementById("progressFill");
const scoreText = document.getElementById("scoreText");
const pointsText = document.getElementById("pointsText");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

// ------------------------------------------------------------
// 2. Game state variables (Level 1: The Forgotten Meadow)
// ------------------------------------------------------------
const LEVEL_NAME = "Level 1: The Forgotten Meadow";
const TOTAL_RELICS = 3;
const REVEAL_RADIUS = 96;     // Generous reveal radius for beginner-friendly exploration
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

let isRunning = false;        // True while the player is actively playing
let isComplete = false;       // True after 100% of the map is explored
let animationFrameId = null;  // Holds requestAnimationFrame so we can stop it
let discoveryPoints = 0;      // Reward points earned by discovering landmarks
let discoveryMessage = "";    // Current toast message shown on screen
let discoveryTimer = 0;       // Frames remaining to display the discovery message

// Track which movement keys are currently held down
const keysPressed = {};

// Player explorer properties: position, size, movement speed, and direction
const player = {
  x: 112,           // Starting horizontal position
  y: 372,           // Starting vertical position
  size: 16,         // Character base size (used for drawing and collision)
  speed: 3.6,       // Top movement speed in pixels per frame
  vx: 0,            // Current horizontal velocity (for smooth movement)
  vy: 0,            // Current vertical velocity (for smooth movement)
  accel: 0.45,      // How quickly the player accelerates toward top speed
  friction: 0.80,   // How quickly the player slows down when keys are released
  facing: 1,        // 1 = facing right, -1 = facing left
  walkCycle: 0      // Small counter used to animate stepping feet
};

// Collectible relics placed along the adventure route
let relics = [];

// Special discoverable landmarks (huts, bridge, treasure spot, signboard, etc.)
let landmarks = [];

// ------------------------------------------------------------
// 3. Map environment data (easy to tweak or rearrange!)
// ------------------------------------------------------------

// Mountain peaks (clustered in the northwest and northeast)
const mountains = [
  // Northwest range
  { x: 118, y: 122, width: 112, height: 88, snow: true },
  { x: 185, y: 134, width: 96, height: 74, snow: true },
  { x: 74, y: 145, width: 82, height: 60, snow: false },
  { x: 244, y: 128, width: 80, height: 58, snow: false },
  // Northeast range
  { x: 635, y: 118, width: 116, height: 92, snow: true },
  { x: 710, y: 136, width: 96, height: 74, snow: true },
  { x: 576, y: 132, width: 78, height: 56, snow: false }
];

// Pine forests (conifer trees)
const pineTrees = [
  // Northwest woods
  { x: 52, y: 205, size: 19 },
  { x: 84, y: 222, size: 22 },
  { x: 58, y: 256, size: 20 },
  { x: 118, y: 205, size: 18 },
  { x: 148, y: 228, size: 16 },
  // Upper-center ridge near the lake
  { x: 312, y: 102, size: 17 },
  { x: 342, y: 84, size: 19 },
  { x: 486, y: 86, size: 18 },
  { x: 518, y: 106, size: 21 },
  { x: 544, y: 142, size: 18 },
  // Eastern forest
  { x: 734, y: 210, size: 21 },
  { x: 702, y: 228, size: 19 },
  { x: 752, y: 252, size: 22 },
  { x: 726, y: 292, size: 19 },
  { x: 748, y: 332, size: 21 },
  { x: 696, y: 344, size: 18 },
  { x: 656, y: 378, size: 20 },
  { x: 718, y: 392, size: 22 },
  // Southern woods
  { x: 248, y: 404, size: 20 },
  { x: 284, y: 422, size: 18 },
  { x: 320, y: 398, size: 19 },
  { x: 528, y: 392, size: 20 },
  { x: 566, y: 416, size: 19 },
  { x: 604, y: 398, size: 21 }
];

// Leafy oak-style trees for variety
const oakTrees = [
  { x: 178, y: 296, size: 15 },
  { x: 210, y: 324, size: 13 },
  { x: 274, y: 212, size: 14 },
  { x: 536, y: 210, size: 15 },
  { x: 568, y: 246, size: 13 },
  { x: 626, y: 318, size: 15 },
  { x: 468, y: 372, size: 14 },
  { x: 196, y: 420, size: 14 }
];

// Rock and boulder clusters near mountains, riverbanks, and trails
const rocks = [
  { x: 132, y: 158, r: 10 },
  { x: 152, y: 164, r: 7 },
  { x: 278, y: 152, r: 9 },
  { x: 356, y: 154, r: 8 },
  { x: 472, y: 178, r: 10 },
  { x: 492, y: 186, r: 6 },
  { x: 602, y: 162, r: 11 },
  { x: 624, y: 170, r: 7 },
  { x: 678, y: 186, r: 9 },
  { x: 350, y: 312, r: 9 },
  { x: 368, y: 320, r: 6 },
  { x: 444, y: 344, r: 10 },
  { x: 158, y: 398, r: 8 },
  { x: 590, y: 360, r: 9 },
  { x: 606, y: 368, r: 6 }
];

// Stone ruin walls (solid rectangular obstacles)
const walls = [
  { x: 185, y: 248, width: 64, height: 14 }, // Short mossy wall south of Stone Arch
  { x: 562, y: 194, width: 14, height: 52 }  // Low ruin wall near Sunlit Shrine
];

// Wooden bridge area (lets the player walk safely across the river)
const bridgeArea = {
  x: 376,
  y: 248,
  width: 58,
  height: 32
};

// Points along the river centerline used for simple water collision
const riverPoints = [
  { x: 418, y: 0 },
  { x: 412, y: 40 },
  { x: 418, y: 80 },
  { x: 416, y: 128 },
  { x: 416, y: 170 },
  { x: 404, y: 210 },
  { x: 405, y: 264 },
  { x: 414, y: 310 },
  { x: 408, y: 355 },
  { x: 400, y: 400 },
  { x: 400, y: 445 },
  { x: 398, y: 480 }
];

// Small wildflowers and grass tufts to bring the meadows to life
const flowers = [
  { x: 155, y: 342, color: "#fff5b8" },
  { x: 230, y: 248, color: "#f6c1c1" },
  { x: 262, y: 312, color: "#fff5b8" },
  { x: 302, y: 346, color: "#dce8ff" },
  { x: 496, y: 288, color: "#fff5b8" },
  { x: 540, y: 332, color: "#f6c1c1" },
  { x: 608, y: 256, color: "#dce8ff" },
  { x: 652, y: 294, color: "#fff5b8" },
  { x: 324, y: 192, color: "#f6c1c1" },
  { x: 498, y: 138, color: "#fff5b8" }
];

const grassTufts = [
  { x: 140, y: 282 }, { x: 204, y: 214 }, { x: 294, y: 268 },
  { x: 322, y: 312 }, { x: 478, y: 224 }, { x: 518, y: 316 },
  { x: 596, y: 218 }, { x: 660, y: 268 }, { x: 452, y: 416 },
  { x: 170, y: 432 }, { x: 626, y: 428 }, { x: 262, y: 176 }
];

// ------------------------------------------------------------
// 4. Setup and reset helpers
// ------------------------------------------------------------

// Reset player position, relics, score, and timer back to the beginning
function resetGameData() {
  player.x = 112;
  player.y = 372;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.walkCycle = 0;
  isComplete = false;

  // Place the three relics in scenic spots along the map
  relics = [
    { x: 238, y: 196, radius: 13, collected: false }, // Northwest meadow
    { x: 522, y: 270, radius: 13, collected: false }, // East of the river bridge
    { x: 676, y: 242, radius: 13, collected: false }  // Eastern highland clearing
  ];

  // Reset discovery points, banner message, and all special landmarks
  discoveryPoints = 0;
  discoveryMessage = "";
  discoveryTimer = 0;

  landmarks = [
    { id: "hut", name: "Cozy Hut", x: 86, y: 344, radius: 42, points: 50, discovered: false },
    { id: "sign", name: "Trail Signboard", x: 162, y: 312, radius: 34, points: 30, discovered: false },
    { id: "arch", name: "Stone Arch", x: 216, y: 178, radius: 42, points: 60, discovered: false },
    { id: "pond", name: "Whispering Pond", x: 416, y: 128, radius: 74, points: 40, discovered: false },
    { id: "bridge", name: "Old Bridge", x: 405, y: 264, radius: 44, points: 50, discovered: false },
    { id: "treasure", name: "Treasure Spot", x: 522, y: 332, radius: 34, points: 100, discovered: false },
    { id: "shrine", name: "Sunlit Shrine", x: 636, y: 248, radius: 42, points: 80, discovered: false }
  ];

  // Clear any held keys so the player doesn't move unexpectedly
  for (const key in keysPressed) {
    delete keysPressed[key];
  }

  resetFog();
  updateInfoBar();
}

// Fill the offscreen fog canvas with dark unexplored mist and reveal the camp
function resetFog() {
  exploredCells.clear();
  explorationPercent = 0;

  fogCtx.globalCompositeOperation = "source-over";
  fogCtx.clearRect(0, 0, fogCanvas.width, fogCanvas.height);
  fogCtx.fillStyle = "rgba(22, 30, 26, 0.90)";
  fogCtx.fillRect(0, 0, fogCanvas.width, fogCanvas.height);

  // Always reveal the starting area around the explorer (without awarding points yet)
  revealFog(player.x, player.y, REVEAL_RADIUS, false);
}

// Mark every grid cell whose center is inside the player's reveal radius.
// Awards points only for cells that have never been visited before.
function markExploredCells(x, y, radius, awardPoints = true) {
  const effectiveRadius = radius * 0.95;

  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const key = col + "," + row;
      // Skip cells already explored so the player never earns duplicate points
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

// Count how many relics the player has found
function countCollectedRelics() {
  let count = 0;
  for (let i = 0; i < relics.length; i++) {
    if (relics[i].collected) {
      count++;
    }
  }
  return count;
}

// Update the small information bar in the HTML page
function updateInfoBar() {
  const collected = countCollectedRelics();
  percentText.textContent = explorationPercent + "%";
  progressFill.style.width = explorationPercent + "%";
  scoreText.textContent = collected + " / " + TOTAL_RELICS;
  pointsText.textContent = discoveryPoints;

  if (isComplete) {
    statusText.textContent = "Complete!";
  } else if (isRunning) {
    statusText.textContent = "Exploring";
  } else {
    statusText.textContent = "Ready";
  }
}

// Stop the animation loop safely
function stopLoops() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

// ------------------------------------------------------------
// 5. Button actions (Start and Restart)
// ------------------------------------------------------------

function startGame() {
  if (isRunning) {
    return;
  }

  // If a previous run was finished, reset everything before starting again
  if (isComplete) {
    resetGameData();
  }

  isRunning = true;
  startBtn.disabled = true;
  updateInfoBar();

  // Kick off the game loop (no timer — explore at your own pace!)
  gameLoop();
}

function restartGame() {
  stopLoops();
  isRunning = false;
  startBtn.disabled = false;

  resetGameData();
  drawScene();
}

// ------------------------------------------------------------
// 6. Game update logic (movement & collecting relics)
// ------------------------------------------------------------

function updateGame() {
  if (!isRunning) {
    return;
  }

  // Check Arrow keys and WASD keys (case-insensitive) to build input direction
  let inputX = 0;
  let inputY = 0;

  if (keysPressed["arrowup"] || keysPressed["w"]) {
    inputY -= 1;
  }
  if (keysPressed["arrowdown"] || keysPressed["s"]) {
    inputY += 1;
  }
  if (keysPressed["arrowleft"] || keysPressed["a"]) {
    inputX -= 1;
  }
  if (keysPressed["arrowright"] || keysPressed["d"]) {
    inputX += 1;
  }

  // Normalize diagonal input so moving diagonally isn't faster
  if (inputX !== 0 && inputY !== 0) {
    const diagonalScale = Math.SQRT1_2;
    inputX *= diagonalScale;
    inputY *= diagonalScale;
  }

  // Smooth velocity: accelerate while holding a key, glide to a stop on release
  if (inputX !== 0 || inputY !== 0) {
    const targetVx = inputX * player.speed;
    const targetVy = inputY * player.speed;
    player.vx += (targetVx - player.vx) * player.accel;
    player.vy += (targetVy - player.vy) * player.accel;
  } else {
    player.vx *= player.friction;
    player.vy *= player.friction;

    // Snap tiny leftover velocity to zero so the player stops cleanly
    if (Math.abs(player.vx) < 0.05) player.vx = 0;
    if (Math.abs(player.vy) < 0.05) player.vy = 0;
  }

  // Update which way the character is facing and animate footsteps
  if (player.vx < -0.1) {
    player.facing = -1;
  } else if (player.vx > 0.1) {
    player.facing = 1;
  }

  const moveSpeed = Math.hypot(player.vx, player.vy);
  if (moveSpeed > 0.2) {
    player.walkCycle += 0.08 * moveSpeed;
  } else {
    player.walkCycle = 0;
  }

  // Move horizontally first, then vertically so the player slides smoothly along obstacles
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

  // Permanently reveal the fog around the explorer's current position
  revealFog(player.x, player.y, REVEAL_RADIUS);
  updateInfoBar();

  // Check if the explorer reached any uncollected relic
  for (let i = 0; i < relics.length; i++) {
    const relic = relics[i];
    if (relic.collected) {
      continue;
    }

    const dx = player.x - relic.x;
    const dy = player.y - relic.y;
    const distance = Math.hypot(dx, dy);

    if (distance < player.size + relic.radius) {
      relic.collected = true;
      discoveryPoints += 25;
      showDiscoveryMessage("Relic Found! (+25 pts)");
      updateInfoBar();
    }
  }

  // Check if the explorer approached a new special landmark
  for (let i = 0; i < landmarks.length; i++) {
    const landmark = landmarks[i];
    if (landmark.discovered) {
      continue;
    }

    const distance = Math.hypot(player.x - landmark.x, player.y - landmark.y);
    if (distance <= landmark.radius + player.size * 0.5) {
      landmark.discovered = true;
      discoveryPoints += landmark.points;
      showDiscoveryMessage("Discovered: " + landmark.name + " (+" + landmark.points + " pts)");
      updateInfoBar();
    }
  }

  // Count down the discovery toast message timer
  if (discoveryTimer > 0) {
    discoveryTimer--;
  }

  // Finish the game when 100% of the map has been explored
  if (explorationPercent >= 100) {
    explorationPercent = 100;
    fogCtx.clearRect(0, 0, fogCanvas.width, fogCanvas.height);
    isRunning = false;
    isComplete = true;
    startBtn.disabled = false;
    stopLoops();
    updateInfoBar();
  }
}

// ------------------------------------------------------------
// 6b. Simple collision detection helpers
// ------------------------------------------------------------

// Check if a circle (the player) overlaps a rectangle (walls or bridge)
function circleHitsRect(cx, cy, radius, rect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.width));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.height));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < radius * radius;
}

// Check if the player's position is in the river or alpine lake (unless on the bridge)
function isPointInWater(x, y, radius) {
  // Allow walking safely across the wooden bridge
  if (
    x >= bridgeArea.x &&
    x <= bridgeArea.x + bridgeArea.width &&
    y >= bridgeArea.y - 4 &&
    y <= bridgeArea.y + bridgeArea.height + 4
  ) {
    return false;
  }

  // Check the alpine lake ellipse (center 416, 128; radii 55, 28)
  const lakeDx = (x - 416) / (55 + radius * 0.5);
  const lakeDy = (y - 128) / (28 + radius * 0.5);
  if (lakeDx * lakeDx + lakeDy * lakeDy < 1) {
    return true;
  }

  // Check distance to the river centerline points
  const riverHalfWidth = 17 + radius * 0.45;
  for (let i = 0; i < riverPoints.length; i++) {
    const p = riverPoints[i];
    if (Math.hypot(x - p.x, y - p.y) < riverHalfWidth) {
      return true;
    }
  }

  return false;
}

// Returns true if moving the player to (x, y) would hit a tree, rock, wall, or water
function collidesWithObstacle(x, y) {
  const hitRadius = player.size * 0.7;

  // 1. Pine trees (collide with trunk area)
  for (let i = 0; i < pineTrees.length; i++) {
    const t = pineTrees[i];
    if (Math.hypot(x - t.x, y - (t.y + t.size * 0.25)) < hitRadius + 8) {
      return true;
    }
  }

  // 2. Oak trees (collide with trunk area)
  for (let i = 0; i < oakTrees.length; i++) {
    const t = oakTrees[i];
    if (Math.hypot(x - t.x, y - (t.y + t.size * 0.3)) < hitRadius + 9) {
      return true;
    }
  }

  // 3. Rocks and boulders
  for (let i = 0; i < rocks.length; i++) {
    const rock = rocks[i];
    if (Math.hypot(x - rock.x, y - rock.y) < hitRadius + rock.r * 0.85) {
      return true;
    }
  }

  // 4. Stone ruin walls
  for (let i = 0; i < walls.length; i++) {
    if (circleHitsRect(x, y, hitRadius, walls[i])) {
      return true;
    }
  }

  // 5. River and lake water
  if (isPointInWater(x, y, hitRadius)) {
    return true;
  }

  return false;
}

// Draw solid stone ruin walls
function drawWalls() {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];

    // Shadow
    ctx.fillStyle = "rgba(40, 36, 28, 0.24)";
    ctx.fillRect(w.x + 3, w.y + 4, w.width, w.height);

    // Wall body
    ctx.fillStyle = "#8c8578";
    ctx.strokeStyle = "#4f4a41";
    ctx.lineWidth = 1.8;
    ctx.fillRect(w.x, w.y, w.width, w.height);
    ctx.strokeRect(w.x, w.y, w.width, w.height);

    // Top stone highlight edge
    ctx.fillStyle = "#b5aea0";
    ctx.fillRect(w.x + 2, w.y + 2, w.width - 4, 4);
  }
}

// ------------------------------------------------------------
// 7. Environment drawing functions (back-to-front layers)
// ------------------------------------------------------------

// Layer 1: Warm sunlit meadow terrain, hills, and subtle atlas grid
function drawTerrain() {
  // Base meadow gradient
  const groundGradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  groundGradient.addColorStop(0, "#b9c98f");
  groundGradient.addColorStop(0.5, "#c9d198");
  groundGradient.addColorStop(1, "#aebe82");
  ctx.fillStyle = groundGradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Soft sunlit clearings and shaded highlands
  const patches = [
    { x: 185, y: 295, rx: 165, ry: 115, rot: -0.15, color: "rgba(130, 165, 98, 0.35)" },
    { x: 585, y: 265, rx: 175, ry: 125, rot: 0.12, color: "rgba(122, 158, 92, 0.35)" },
    { x: 160, y: 115, rx: 165, ry: 80, rot: -0.08, color: "rgba(138, 128, 102, 0.25)" },
    { x: 660, y: 110, rx: 155, ry: 80, rot: 0.1, color: "rgba(138, 128, 102, 0.25)" },
    { x: 400, y: 260, rx: 220, ry: 150, rot: 0, color: "rgba(235, 224, 176, 0.28)" }
  ];

  for (let i = 0; i < patches.length; i++) {
    const p = patches[i];
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.rx, p.ry, p.rot, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle parchment map grid
  ctx.strokeStyle = "rgba(92, 74, 46, 0.10)";
  ctx.lineWidth = 1;
  const gridSize = 40;

  for (let x = gridSize; x < canvas.width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = gridSize; y < canvas.height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Grass tufts and wildflowers
  ctx.strokeStyle = "rgba(74, 110, 56, 0.55)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < grassTufts.length; i++) {
    const g = grassTufts[i];
    ctx.beginPath();
    ctx.moveTo(g.x - 4, g.y);
    ctx.lineTo(g.x - 7, g.y - 6);
    ctx.moveTo(g.x, g.y);
    ctx.lineTo(g.x, g.y - 8);
    ctx.moveTo(g.x + 4, g.y);
    ctx.lineTo(g.x + 7, g.y - 6);
    ctx.stroke();
  }

  for (let i = 0; i < flowers.length; i++) {
    const f = flowers[i];
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(f.x, f.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Helper to trace the winding river path from north to south
function traceRiverPath() {
  ctx.beginPath();
  ctx.moveTo(418, -10);
  ctx.bezierCurveTo(385, 65, 445, 110, 416, 170);
  ctx.bezierCurveTo(378, 240, 435, 305, 404, 375);
  ctx.bezierCurveTo(384, 422, 412, 455, 398, canvas.height + 10);
}

// Layer 2: Flowing river, alpine lake, shorelines, and ripples
function drawRiverAndLake() {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Sandy riverbank outer edge
  traceRiverPath();
  ctx.strokeStyle = "#d9c89a";
  ctx.lineWidth = 52;
  ctx.stroke();

  // Deeper bank border
  traceRiverPath();
  ctx.strokeStyle = "#487c8c";
  ctx.lineWidth = 42;
  ctx.stroke();

  // Main turquoise river water
  traceRiverPath();
  ctx.strokeStyle = "#5ea3b8";
  ctx.lineWidth = 34;
  ctx.stroke();

  // Bright inner current
  traceRiverPath();
  ctx.strokeStyle = "#82c2d4";
  ctx.lineWidth = 14;
  ctx.stroke();

  // Northern alpine lake fed by the river
  ctx.fillStyle = "#d9c89a";
  ctx.beginPath();
  ctx.ellipse(416, 128, 62, 34, 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#589cb2";
  ctx.strokeStyle = "#427382";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(416, 128, 55, 28, 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Gentle water ripples inside the lake and river
  ctx.strokeStyle = "rgba(235, 250, 255, 0.6)";
  ctx.lineWidth = 1.8;
  const ripples = [
    { x: 394, y: 122, w: 18 },
    { x: 424, y: 134, w: 22 },
    { x: 406, y: 204, w: 14 },
    { x: 402, y: 318, w: 15 },
    { x: 396, y: 416, w: 16 }
  ];
  for (let i = 0; i < ripples.length; i++) {
    const r = ripples[i];
    ctx.beginPath();
    ctx.moveTo(r.x - r.w / 2, r.y);
    ctx.quadraticCurveTo(r.x, r.y - 3, r.x + r.w / 2, r.y);
    ctx.stroke();
  }

  ctx.restore();
}

// Helper to trace the main winding adventure trail
function traceAdventurePath() {
  ctx.beginPath();
  ctx.moveTo(112, 372);
  ctx.bezierCurveTo(148, 302, 182, 232, 238, 196);
  ctx.bezierCurveTo(295, 168, 326, 266, 405, 264);
  ctx.bezierCurveTo(456, 262, 488, 272, 522, 270);
  ctx.bezierCurveTo(582, 268, 622, 252, 676, 242);
}

// Layer 3: Winding dirt path with soft borders and dashed trail line
function drawPaths() {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  // Dark earthy edge
  traceAdventurePath();
  ctx.strokeStyle = "rgba(122, 92, 56, 0.55)";
  ctx.lineWidth = 28;
  ctx.stroke();

  // Warm sandstone dirt path
  traceAdventurePath();
  ctx.strokeStyle = "#e2cfa0";
  ctx.lineWidth = 22;
  ctx.stroke();

  // Subtle dashed explorer route in the middle
  traceAdventurePath();
  ctx.strokeStyle = "rgba(138, 102, 54, 0.55)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 8]);
  ctx.stroke();

  ctx.restore();
}

// Layer 4: Wooden footbridge crossing the river on the main path
function drawBridge(cx, cy, width, height) {
  ctx.save();
  ctx.translate(cx, cy);

  // Shadow on water underneath
  ctx.fillStyle = "rgba(32, 60, 70, 0.35)";
  ctx.fillRect(-width / 2, -height / 2 + 5, width, height);

  // Bridge base planks
  ctx.fillStyle = "#9c6d3f";
  ctx.strokeStyle = "#5c3d1e";
  ctx.lineWidth = 2;
  ctx.fillRect(-width / 2, -height / 2, width, height);
  ctx.strokeRect(-width / 2, -height / 2, width, height);

  // Individual vertical plank lines
  ctx.strokeStyle = "#6e4924";
  ctx.lineWidth = 1.5;
  for (let x = -width / 2 + 10; x < width / 2; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x, -height / 2);
    ctx.lineTo(x, height / 2);
    ctx.stroke();
  }

  // Top and bottom wooden railings
  ctx.fillStyle = "#7a512a";
  ctx.fillRect(-width / 2 - 2, -height / 2 - 3, width + 4, 5);
  ctx.fillRect(-width / 2 - 2, height / 2 - 2, width + 4, 5);

  ctx.restore();
}

// Layer 5: Layered mountains with sunlit faces, shadows, and snow caps
function drawMountains() {
  for (let i = 0; i < mountains.length; i++) {
    const m = mountains[i];
    const leftX = m.x - m.width / 2;
    const rightX = m.x + m.width / 2;
    const topY = m.y - m.height;

    // Ground shadow
    ctx.fillStyle = "rgba(46, 40, 30, 0.18)";
    ctx.beginPath();
    ctx.ellipse(m.x + 8, m.y + 4, m.width * 0.48, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lit left slope
    ctx.fillStyle = "#8f8373";
    ctx.beginPath();
    ctx.moveTo(m.x, topY);
    ctx.lineTo(leftX, m.y);
    ctx.lineTo(m.x, m.y);
    ctx.closePath();
    ctx.fill();

    // Shaded right slope
    ctx.fillStyle = "#6b6154";
    ctx.beginPath();
    ctx.moveTo(m.x, topY);
    ctx.lineTo(m.x, m.y);
    ctx.lineTo(rightX, m.y);
    ctx.closePath();
    ctx.fill();

    // Crisp outline
    ctx.strokeStyle = "#4d453b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(leftX, m.y);
    ctx.lineTo(m.x, topY);
    ctx.lineTo(rightX, m.y);
    ctx.stroke();

    // Snow cap for the taller peaks
    if (m.snow) {
      const capY = topY + m.height * 0.34;
      const capLeft = m.x - m.width * 0.17;
      const capRight = m.x + m.width * 0.17;

      ctx.fillStyle = "#f4f1ea";
      ctx.beginPath();
      ctx.moveTo(m.x, topY);
      ctx.lineTo(capLeft, capY);
      ctx.lineTo(m.x - 5, capY - 5);
      ctx.lineTo(m.x + 4, capY + 2);
      ctx.lineTo(capRight, capY - 2);
      ctx.closePath();
      ctx.fill();
    }
  }
}

// Layer 6: Smooth rocks and boulders with highlights
function drawRocks() {
  for (let i = 0; i < rocks.length; i++) {
    const rock = rocks[i];

    // Shadow
    ctx.fillStyle = "rgba(40, 36, 28, 0.22)";
    ctx.beginPath();
    ctx.ellipse(rock.x + 2, rock.y + rock.r * 0.5, rock.r * 1.1, rock.r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stone body
    ctx.fillStyle = "#8a857a";
    ctx.strokeStyle = "#59554d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(rock.x, rock.y, rock.r, rock.r * 0.72, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Top highlight facet
    ctx.fillStyle = "#b3aea4";
    ctx.beginPath();
    ctx.ellipse(rock.x - rock.r * 0.25, rock.y - rock.r * 0.22, rock.r * 0.45, rock.r * 0.24, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Helper for drawing a single layered pine tree
function drawPineTree(x, y, size) {
  // Soft shadow on the grass
  ctx.fillStyle = "rgba(35, 52, 28, 0.25)";
  ctx.beginPath();
  ctx.ellipse(x + 3, y + size * 0.58, size * 0.6, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = "#6b4728";
  ctx.fillRect(x - 3, y + size * 0.32, 6, size * 0.28);

  // Bottom foliage tier
  ctx.fillStyle = "#2f5d3a";
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.35);
  ctx.lineTo(x - size * 0.72, y + size * 0.38);
  ctx.lineTo(x + size * 0.72, y + size * 0.38);
  ctx.closePath();
  ctx.fill();

  // Top foliage tier (slightly brighter)
  ctx.fillStyle = "#3f784c";
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.95);
  ctx.lineTo(x - size * 0.56, y - size * 0.02);
  ctx.lineTo(x + size * 0.56, y - size * 0.02);
  ctx.closePath();
  ctx.fill();

  // Subtle sunlit highlight edge on the left side
  ctx.strokeStyle = "#5b9a66";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x, y - size * 0.92);
  ctx.lineTo(x - size * 0.52, y - size * 0.04);
  ctx.stroke();
}

// Helper for drawing a round leafy oak tree
function drawOakTree(x, y, size) {
  // Ground shadow
  ctx.fillStyle = "rgba(35, 52, 28, 0.24)";
  ctx.beginPath();
  ctx.ellipse(x + 3, y + size * 0.85, size * 0.78, size * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Trunk
  ctx.fillStyle = "#6b4728";
  ctx.fillRect(x - 3, y + size * 0.15, 6, size * 0.72);

  // Canopy base
  ctx.fillStyle = "#4d7d43";
  ctx.strokeStyle = "#33542c";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sunlit leaf puff
  ctx.fillStyle = "#6ca358";
  ctx.beginPath();
  ctx.arc(x - size * 0.28, y - size * 0.26, size * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

// Layer 7: Draw all pine and oak forests
function drawForests() {
  for (let i = 0; i < pineTrees.length; i++) {
    const t = pineTrees[i];
    drawPineTree(t.x, t.y, t.size);
  }

  for (let i = 0; i < oakTrees.length; i++) {
    const t = oakTrees[i];
    drawOakTree(t.x, t.y, t.size);
  }
}

// Show a brief discovery notification banner near the top of the canvas
function showDiscoveryMessage(message) {
  discoveryMessage = message;
  discoveryTimer = 170; // ~2.8 seconds at 60fps
}

// Draw the discovery notification banner when active
function drawDiscoveryMessage() {
  if (discoveryTimer <= 0 || !discoveryMessage) {
    return;
  }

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

// Layer 8: Simple landmarks to make The Forgotten Meadow fun to explore
function drawLandmarkLabel(text, x, y, discovered) {
  ctx.save();
  ctx.font = "bold 11px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillStyle = discovered ? "#6b470c" : "rgba(44, 36, 25, 0.78)";
  ctx.fillText(discovered ? "★ " + text : text, x, y);
  ctx.restore();
}

function drawLandmarks() {
  const byId = {};
  for (let i = 0; i < landmarks.length; i++) {
    byId[landmarks[i].id] = landmarks[i];
  }

  // 1. Cozy Wooden Hut (southwest)
  const tx = 86;
  const ty = 344;
  ctx.fillStyle = "rgba(40, 34, 24, 0.22)";
  ctx.beginPath();
  ctx.ellipse(tx + 3, ty + 14, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hut walls
  ctx.fillStyle = "#c9a675";
  ctx.strokeStyle = "#5c3d1e";
  ctx.lineWidth = 1.6;
  ctx.fillRect(tx - 14, ty - 4, 28, 18);
  ctx.strokeRect(tx - 14, ty - 4, 28, 18);

  // Warm wooden roof
  ctx.fillStyle = "#8c4a2f";
  ctx.beginPath();
  ctx.moveTo(tx, ty - 18);
  ctx.lineTo(tx - 18, ty - 2);
  ctx.lineTo(tx + 18, ty - 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Door and small glowing window
  ctx.fillStyle = "#5c3d1e";
  ctx.fillRect(tx - 4, ty + 3, 8, 11);
  ctx.fillStyle = "#ffd97d";
  ctx.fillRect(tx + 6, ty + 2, 5, 5);
  drawLandmarkLabel("Cozy Hut", tx, ty + 28, byId.hut && byId.hut.discovered);

  // 2. Trail Signboard (along the southwest path)
  const sgx = 162;
  const sgy = 312;
  ctx.fillStyle = "#6b4728";
  ctx.fillRect(sgx - 2, sgy - 8, 4, 20);
  ctx.fillStyle = "#d9b782";
  ctx.strokeStyle = "#5c3d1e";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(sgx - 10, sgy - 12);
  ctx.lineTo(sgx + 12, sgy - 12);
  ctx.lineTo(sgx + 17, sgy - 6);
  ctx.lineTo(sgx + 12, sgy);
  ctx.lineTo(sgx - 10, sgy);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  drawLandmarkLabel("Signboard", sgx, sgy + 24, byId.sign && byId.sign.discovered);

  // 3. Old Stone Arch (northwest meadow)
  const ax = 216;
  const ay = 178;
  ctx.fillStyle = "rgba(40, 36, 28, 0.18)";
  ctx.beginPath();
  ctx.ellipse(ax, ay + 14, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#7d766b";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(ax, ay + 10, 15, Math.PI, 0);
  ctx.stroke();

  ctx.strokeStyle = "#a8a196";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ax, ay + 10, 17, Math.PI, 0);
  ctx.stroke();
  drawLandmarkLabel("Stone Arch", ax, ay - 14, byId.arch && byId.arch.discovered);

  // 4. Whispering Pond label
  drawLandmarkLabel("Whispering Pond", 416, 94, byId.pond && byId.pond.discovered);

  // 5. Old Bridge label
  drawLandmarkLabel("Old Bridge", 405, 294, byId.bridge && byId.bridge.discovered);

  // 6. Treasure Spot (golden X and small chest east of the river)
  const trx = 522;
  const tryPos = 332;
  ctx.strokeStyle = "#b94a38";
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(trx - 9, tryPos - 9);
  ctx.lineTo(trx + 9, tryPos + 9);
  ctx.moveTo(trx + 9, tryPos - 9);
  ctx.lineTo(trx - 9, tryPos + 9);
  ctx.stroke();

  ctx.fillStyle = "#b87a2e";
  ctx.strokeStyle = "#5c3a12";
  ctx.lineWidth = 1.5;
  ctx.fillRect(trx + 10, tryPos - 4, 14, 10);
  ctx.strokeRect(trx + 10, tryPos - 4, 14, 10);
  ctx.fillStyle = "#f0b429";
  ctx.fillRect(trx + 15, tryPos - 1, 4, 4);
  drawLandmarkLabel("Treasure Spot", trx + 4, tryPos + 24, byId.treasure && byId.treasure.discovered);

  // 7. Sunlit Shrine (eastern clearing)
  const sx = 636;
  const sy = 248;
  ctx.fillStyle = "rgba(40, 36, 28, 0.2)";
  ctx.beginPath();
  ctx.ellipse(sx, sy + 16, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#cfc8ba";
  ctx.strokeStyle = "#5c564c";
  ctx.lineWidth = 1.6;
  ctx.fillRect(sx - 10, sy + 8, 20, 8);
  ctx.strokeRect(sx - 10, sy + 8, 20, 8);

  ctx.beginPath();
  ctx.moveTo(sx - 6, sy + 8);
  ctx.lineTo(sx - 4, sy - 14);
  ctx.lineTo(sx, sy - 20);
  ctx.lineTo(sx + 4, sy - 14);
  ctx.lineTo(sx + 6, sy + 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f0b429";
  ctx.beginPath();
  ctx.arc(sx, sy - 6, 3, 0, Math.PI * 2);
  ctx.fill();
  drawLandmarkLabel("Sunlit Shrine", sx, sy + 30, byId.shrine && byId.shrine.discovered);
}

// Layer 9: Subtle inner map border and decorative compass rose
function drawMapFrameAndCompass() {
  // Inner parchment frame line
  ctx.strokeStyle = "rgba(92, 68, 38, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

  // Vignette shading around edges for an illustrated atlas look
  const vignette = ctx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, 230,
    canvas.width / 2, canvas.height / 2, 470
  );
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(62, 44, 22, 0.28)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Compass rose in bottom-left corner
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

  // East/West points
  ctx.fillStyle = "#7a6548";
  ctx.beginPath();
  ctx.moveTo(r - 6, 0);
  ctx.lineTo(0, -4);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-r + 6, 0);
  ctx.lineTo(0, -4);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();

  // North pointer
  ctx.fillStyle = "#b94a38";
  ctx.beginPath();
  ctx.moveTo(0, -r + 4);
  ctx.lineTo(-5, 0);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();

  // South pointer
  ctx.fillStyle = "#4d3d29";
  ctx.beginPath();
  ctx.moveTo(0, r - 4);
  ctx.lineTo(-5, 0);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();

  // Cardinal labels
  ctx.fillStyle = "#2c2419";
  ctx.font = "bold 10px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", 0, -r - 4);
  ctx.restore();
}

// Draw uncollected relics as glowing gold diamond markers
function drawRelics() {
  for (let i = 0; i < relics.length; i++) {
    const relic = relics[i];
    if (relic.collected) {
      continue;
    }

    ctx.save();
    ctx.translate(relic.x, relic.y);

    // Outer glow ring
    ctx.strokeStyle = "rgba(240, 180, 41, 0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, relic.radius + 5, 0, Math.PI * 2);
    ctx.stroke();

    // Diamond marker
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

// Draw the custom explorer character so it stands out clearly on the map
function drawPlayer() {
  const s = player.size;
  const bob = player.walkCycle > 0 ? Math.abs(Math.sin(player.walkCycle)) * 2.5 : 0;
  const footSwing = player.walkCycle > 0 ? Math.sin(player.walkCycle) * 4 : 0;

  ctx.save();
  ctx.translate(player.x, player.y);

  // Subtle high-contrast ring under the player so they are always easy to spot
  ctx.fillStyle = "rgba(255, 250, 235, 0.38)";
  ctx.strokeStyle = "rgba(255, 250, 235, 0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, s * 0.72, s * 0.95, s * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Ground shadow
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.72, s * 0.65, s * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flip horizontally to face the direction the player is walking
  ctx.scale(player.facing, 1);
  ctx.translate(0, -bob);

  // Boots / legs
  ctx.fillStyle = "#3f2b1d";
  ctx.beginPath();
  ctx.ellipse(-4 - footSwing * 0.5, s * 0.62, 4, 3.2, 0, 0, Math.PI * 2);
  ctx.ellipse(4 + footSwing * 0.5, s * 0.62, 4, 3.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Explorer backpack behind the body
  ctx.fillStyle = "#8c5a2b";
  ctx.strokeStyle = "#3e2612";
  ctx.lineWidth = 1.6;
  ctx.fillRect(-s * 0.68, -s * 0.12, s * 0.42, s * 0.62);
  ctx.strokeRect(-s * 0.68, -s * 0.12, s * 0.42, s * 0.62);

  // Tunic / adventure cloak (bright crimson for strong contrast on green/blue)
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

  // Gold belt across the tunic
  ctx.fillStyle = "#f0b429";
  ctx.fillRect(-s * 0.39, s * 0.18, s * 0.8, 3.5);

  // Head
  ctx.fillStyle = "#f3cfa4";
  ctx.strokeStyle = "#5c3d24";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, -s * 0.42, s * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Simple eye showing forward direction
  ctx.fillStyle = "#2c2419";
  ctx.beginPath();
  ctx.arc(s * 0.16, -s * 0.42, 1.9, 0, Math.PI * 2);
  ctx.fill();

  // Explorer hat brim
  ctx.fillStyle = "#6b4423";
  ctx.strokeStyle = "#3a2210";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, -s * 0.68, s * 0.62, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Explorer hat crown
  ctx.fillStyle = "#7c5029";
  ctx.beginPath();
  ctx.arc(0, -s * 0.72, s * 0.34, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Gold hat band
  ctx.strokeStyle = "#f0b429";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-s * 0.32, -s * 0.72);
  ctx.lineTo(s * 0.32, -s * 0.72);
  ctx.stroke();

  ctx.restore();
}

// Draw a friendly banner message before starting or after finishing
function drawOverlayMessage(title, subtitle) {
  const boxWidth = 420;
  const boxHeight = 96;
  const x = (canvas.width - boxWidth) / 2;
  const y = (canvas.height - boxHeight) / 2;

  ctx.save();
  ctx.fillStyle = "rgba(44, 36, 25, 0.86)";
  ctx.strokeStyle = "#e0b35c";
  ctx.lineWidth = 3;
  ctx.fillRect(x, y, boxWidth, boxHeight);
  ctx.strokeRect(x, y, boxWidth, boxHeight);

  ctx.fillStyle = "#fffaf0";
  ctx.font = "bold 24px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(title, canvas.width / 2, y + 40);

  ctx.fillStyle = "#f4ead2";
  ctx.font = "15px Arial, sans-serif";
  ctx.fillText(subtitle, canvas.width / 2, y + 70);
  ctx.restore();
}

// Draw every layer of the adventure map in order
function drawScene() {
  drawTerrain();
  drawRiverAndLake();
  drawPaths();
  drawBridge(405, 264, 58, 28);
  drawMountains();
  drawRocks();
  drawWalls();
  drawForests();
  drawLandmarks();
  drawRelics();
  // Draw the unexplored fog layer over the map (keeps discovered areas visible)
  ctx.drawImage(fogCanvas, 0, 0);
  drawPlayer();
  drawMapFrameAndCompass();
  drawDiscoveryMessage();

  if (isComplete) {
    drawOverlayMessage("Meadow Complete! (100%)", "Total Points: " + discoveryPoints + " · Press Restart to play again.");
  } else if (!isRunning) {
    drawOverlayMessage(LEVEL_NAME, "Press Start to explore freely at your own pace.");
  }
}

// Main animation loop: update state, then redraw the canvas
function gameLoop() {
  updateGame();
  drawScene();

  if (isRunning) {
    animationFrameId = requestAnimationFrame(gameLoop);
  }
}

// ------------------------------------------------------------
// 8. Event listeners
// ------------------------------------------------------------

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

window.addEventListener("keydown", function (event) {
  const key = event.key.toLowerCase();

  // Prevent arrow keys from scrolling the page while playing
  if (
    isRunning &&
    ["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)
  ) {
    event.preventDefault();
  }

  keysPressed[key] = true;
});

window.addEventListener("keyup", function (event) {
  keysPressed[event.key.toLowerCase()] = false;
});

// Clear held keys if the browser tab loses focus so movement never gets stuck
window.addEventListener("blur", function () {
  for (const key in keysPressed) {
    delete keysPressed[key];
  }
});

// ------------------------------------------------------------
// 9. Initial render when the page first opens
// ------------------------------------------------------------
resetGameData();
drawScene();
