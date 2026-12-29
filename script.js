/*
  script.js
  Basic starter script for the Map Completion adventure page.
  Uses only plain JavaScript and the HTML5 Canvas 2D API.
*/

// ------------------------------------------------------------
// 1. Grab references to HTML elements we need to update or listen to
// ------------------------------------------------------------
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const statusText = document.getElementById("statusText");
const scoreText = document.getElementById("scoreText");
const timeText = document.getElementById("timeText");

const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");

// ------------------------------------------------------------
// 2. Game state variables
// ------------------------------------------------------------
const TOTAL_RELICS = 3;

let isRunning = false;        // True while the player is actively playing
let isComplete = false;       // True after all relics are collected
let elapsedSeconds = 0;       // Seconds spent in the current run
let timerId = null;           // Holds the interval timer so we can stop it
let animationFrameId = null;  // Holds requestAnimationFrame so we can stop it

// Track which movement keys are currently held down
const keysPressed = {};

// Player explorer starting properties
const player = {
  x: 110,
  y: 360,
  radius: 14,
  speed: 3.2
};

// Simple collectible markers placed on the adventure map
let relics = [];

// Fixed decorative trees for the simple adventure scene
const trees = [
  { x: 90, y: 110, size: 22 },
  { x: 145, y: 90, size: 18 },
  { x: 120, y: 170, size: 20 },
  { x: 640, y: 120, size: 24 },
  { x: 700, y: 145, size: 19 },
  { x: 720, y: 310, size: 22 },
  { x: 660, y: 365, size: 18 },
  { x: 250, y: 385, size: 20 },
  { x: 310, y: 410, size: 17 },
  { x: 520, y: 100, size: 18 }
];

// ------------------------------------------------------------
// 3. Setup and reset helpers
// ------------------------------------------------------------

// Reset player position, relics, score, and timer back to the beginning
function resetGameData() {
  player.x = 110;
  player.y = 360;
  elapsedSeconds = 0;
  isComplete = false;

  // Create fresh relic objects so they are all uncollected again
  relics = [
    { x: 240, y: 150, radius: 13, collected: false },
    { x: 465, y: 270, radius: 13, collected: false },
    { x: 675, y: 215, radius: 13, collected: false }
  ];

  // Clear any held keys so the player doesn't move unexpectedly
  for (const key in keysPressed) {
    delete keysPressed[key];
  }

  updateInfoBar();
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
  scoreText.textContent = collected + " / " + TOTAL_RELICS;
  timeText.textContent = elapsedSeconds + "s";

  if (isComplete) {
    statusText.textContent = "Complete!";
  } else if (isRunning) {
    statusText.textContent = "Exploring";
  } else {
    statusText.textContent = "Ready";
  }
}

// Stop the background timer and animation loop safely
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
// 4. Button actions (Start and Restart)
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

  // Increase the timer once every second
  timerId = setInterval(function () {
    elapsedSeconds++;
    timeText.textContent = elapsedSeconds + "s";
  }, 1000);

  // Kick off the game loop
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
// 5. Game update logic (movement & collecting relics)
// ------------------------------------------------------------

function updateGame() {
  if (!isRunning) {
    return;
  }

  // Check Arrow keys and WASD keys to move the explorer
  let moveX = 0;
  let moveY = 0;

  if (keysPressed["ArrowUp"] || keysPressed["w"] || keysPressed["W"]) {
    moveY -= 1;
  }
  if (keysPressed["ArrowDown"] || keysPressed["s"] || keysPressed["S"]) {
    moveY += 1;
  }
  if (keysPressed["ArrowLeft"] || keysPressed["a"] || keysPressed["A"]) {
    moveX -= 1;
  }
  if (keysPressed["ArrowRight"] || keysPressed["d"] || keysPressed["D"]) {
    moveX += 1;
  }

  // Normalize diagonal movement so moving diagonally isn't faster
  if (moveX !== 0 && moveY !== 0) {
    const diagonalScale = Math.SQRT1_2;
    moveX *= diagonalScale;
    moveY *= diagonalScale;
  }

  player.x += moveX * player.speed;
  player.y += moveY * player.speed;

  // Keep the explorer inside the borders of the canvas
  const margin = player.radius + 8;
  player.x = Math.max(margin, Math.min(canvas.width - margin, player.x));
  player.y = Math.max(margin, Math.min(canvas.height - margin, player.y));

  // Check if the explorer reached any uncollected relic
  for (let i = 0; i < relics.length; i++) {
    const relic = relics[i];
    if (relic.collected) {
      continue;
    }

    const dx = player.x - relic.x;
    const dy = player.y - relic.y;
    const distance = Math.hypot(dx, dy);

    if (distance < player.radius + relic.radius) {
      relic.collected = true;
      updateInfoBar();
    }
  }

  // Check if all relics have been discovered
  if (countCollectedRelics() === TOTAL_RELICS) {
    isRunning = false;
    isComplete = true;
    startBtn.disabled = false;
    stopLoops();
    updateInfoBar();
  }
}

// ------------------------------------------------------------
// 6. Drawing functions for the simple adventure map
// ------------------------------------------------------------

// Draw the parchment map background and subtle map grid lines
function drawBackground() {
  ctx.fillStyle = "#dfd0a6";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid lines like an old explorer's map
  ctx.strokeStyle = "rgba(108, 81, 50, 0.14)";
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

  // Simple meadow patches
  ctx.fillStyle = "rgba(92, 138, 88, 0.35)";
  ctx.beginPath();
  ctx.ellipse(210, 210, 145, 95, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(590, 250, 155, 115, 0.15, 0, Math.PI * 2);
  ctx.fill();

  // Small blue lake
  ctx.fillStyle = "#6fa3b5";
  ctx.strokeStyle = "#4d7c8d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(420, 145, 78, 42, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Dashed winding adventure trail
  ctx.save();
  ctx.strokeStyle = "#9b7646";
  ctx.lineWidth = 4;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(110, 360);
  ctx.quadraticCurveTo(175, 230, 240, 150);
  ctx.quadraticCurveTo(350, 260, 465, 270);
  ctx.quadraticCurveTo(580, 280, 675, 215);
  ctx.stroke();
  ctx.restore();
}

// Draw simple pine-style trees on the map
function drawTrees() {
  for (let i = 0; i < trees.length; i++) {
    const tree = trees[i];

    // Trunk
    ctx.fillStyle = "#6b4728";
    ctx.fillRect(tree.x - 4, tree.y + tree.size * 0.45, 8, 12);

    // Foliage triangle
    ctx.fillStyle = "#3f6e48";
    ctx.beginPath();
    ctx.moveTo(tree.x, tree.y - tree.size);
    ctx.lineTo(tree.x - tree.size * 0.75, tree.y + tree.size * 0.55);
    ctx.lineTo(tree.x + tree.size * 0.75, tree.y + tree.size * 0.55);
    ctx.closePath();
    ctx.fill();

    // Subtle outline
    ctx.strokeStyle = "#2b4d32";
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

// Draw a simple mountain range in the upper-left corner
function drawMountains() {
  const peaks = [
    { x: 260, y: 110, width: 70, height: 55 },
    { x: 315, y: 115, width: 60, height: 48 }
  ];

  for (let i = 0; i < peaks.length; i++) {
    const peak = peaks[i];

    // Mountain body
    ctx.fillStyle = "#8d8170";
    ctx.beginPath();
    ctx.moveTo(peak.x, peak.y - peak.height);
    ctx.lineTo(peak.x - peak.width / 2, peak.y);
    ctx.lineTo(peak.x + peak.width / 2, peak.y);
    ctx.closePath();
    ctx.fill();

    // Snow cap
    ctx.fillStyle = "#f2eee6";
    ctx.beginPath();
    ctx.moveTo(peak.x, peak.y - peak.height);
    ctx.lineTo(peak.x - peak.width * 0.16, peak.y - peak.height * 0.65);
    ctx.lineTo(peak.x + peak.width * 0.16, peak.y - peak.height * 0.65);
    ctx.closePath();
    ctx.fill();
  }
}

// Draw a small compass rose in the bottom-left corner
function drawCompass() {
  const cx = 56;
  const cy = canvas.height - 56;
  const r = 24;

  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = "rgba(244, 234, 210, 0.85)";
  ctx.strokeStyle = "#6c5132";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // North pointer
  ctx.fillStyle = "#b94a38";
  ctx.beginPath();
  ctx.moveTo(0, -r + 5);
  ctx.lineTo(-5, 0);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();

  // South pointer
  ctx.fillStyle = "#4d3d29";
  ctx.beginPath();
  ctx.moveTo(0, r - 5);
  ctx.lineTo(-5, 0);
  ctx.lineTo(5, 0);
  ctx.closePath();
  ctx.fill();

  // "N" label
  ctx.fillStyle = "#2c2419";
  ctx.font = "bold 10px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("N", 0, -r - 4);

  ctx.restore();
}

// Draw uncollected relics as bright diamond markers
function drawRelics() {
  for (let i = 0; i < relics.length; i++) {
    const relic = relics[i];
    if (relic.collected) {
      continue;
    }

    ctx.save();
    ctx.translate(relic.x, relic.y);

    // Outer glow ring
    ctx.strokeStyle = "rgba(201, 138, 43, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, relic.radius + 5, 0, Math.PI * 2);
    ctx.stroke();

    // Diamond shape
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

// Draw the player explorer token
function drawPlayer() {
  // Soft shadow underneath the explorer
  ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + player.radius - 2, player.radius * 0.85, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Explorer circle
  ctx.fillStyle = "#b94a38";
  ctx.strokeStyle = "#fffaf0";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Small compass dot in the center
  ctx.fillStyle = "#fffaf0";
  ctx.beginPath();
  ctx.arc(player.x, player.y, 4, 0, Math.PI * 2);
  ctx.fill();
}

// Draw a friendly banner message before starting or after finishing
function drawOverlayMessage(title, subtitle) {
  const boxWidth = 420;
  const boxHeight = 96;
  const x = (canvas.width - boxWidth) / 2;
  const y = (canvas.height - boxHeight) / 2;

  ctx.save();
  ctx.fillStyle = "rgba(44, 36, 25, 0.84)";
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

// Draw the full adventure scene
function drawScene() {
  drawBackground();
  drawMountains();
  drawTrees();
  drawRelics();
  drawPlayer();
  drawCompass();

  if (isComplete) {
    drawOverlayMessage("Map Complete!", "All relics found in " + elapsedSeconds + "s! Press Restart to play again.");
  } else if (!isRunning) {
    drawOverlayMessage("Ready for Adventure", "Press Start to explore the map.");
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
// 7. Event listeners
// ------------------------------------------------------------

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", restartGame);

window.addEventListener("keydown", function (event) {
  // Prevent arrow keys from scrolling the page while playing
  if (
    isRunning &&
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)
  ) {
    event.preventDefault();
  }

  keysPressed[event.key] = true;
});

window.addEventListener("keyup", function (event) {
  keysPressed[event.key] = false;
});

// ------------------------------------------------------------
// 8. Initial render when the page first opens
// ------------------------------------------------------------
resetGameData();
drawScene();
