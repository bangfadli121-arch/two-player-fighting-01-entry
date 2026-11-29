// Ember Clash v4 — sprite sheets: chroma-key the pure-green background,
// trim each 3x3 cell to the character's own bounding box, and keep the
// anchor (feet) so every pose plants on the same ground line.
//
// A cell is 640 x 426.67 in a 1920x1280 sheet; poses bleed a pixel or two
// past their cell edge, so trimming by alpha (not by cell bounds) is what
// keeps feet aligned and stops a neighbour pose's edge leaking in.

import { POSES, SHEET_COLS, SHEET_ROWS, SHEET_W, SHEET_H, FIGHTER_DRAW_H } from './config.js';

const CELL_W = SHEET_W / SHEET_COLS;
const CELL_H = SHEET_H / SHEET_ROWS;

// A pixel counts as green-screen when green dominates red and blue by a
// wide margin. Anti-aliased fringe pixels get partial alpha instead of a
// hard cut, and any leftover green tint is pulled out (despill) so no
// green halo survives around fur and feathers.
function keyGreen(imageData) {
  const d = imageData.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const excess = g - Math.max(r, b);
    if (excess > 95 && g > 150) {
      d[i + 3] = 0;
    } else if (excess > 28) {
      d[i + 3] = Math.round(d[i + 3] * (1 - (excess - 28) / 90));
      d[i + 1] = Math.max(r, b);
    } else if (g > r && g > b) {
      d[i + 1] = Math.max(r, b);
    }
  }
  return imageData;
}

function trimCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let minX = canvas.width;
  let minY = canvas.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      if (data[(y * canvas.width + x) * 4 + 3] > 24) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return { canvas, anchorX: 0.5, anchorY: 1 };
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  out.getContext('2d').drawImage(canvas, minX, minY, w, h, 0, 0, w, h);
  return {
    canvas: out,
    // Feet sit at the bottom centre of the trimmed box; the draw code
    // plants anchorX/anchorY of the sprite on the fighter's position.
    anchorX: (minX + maxX) / 2 - minX + 0.5,
    anchorY: h,
  };
}

function sliceSheet(img) {
  const poses = [];
  for (let i = 0; i < SHEET_COLS * SHEET_ROWS; i++) {
    const col = i % SHEET_COLS;
    const row = Math.floor(i / SHEET_COLS);
    const cell = document.createElement('canvas');
    cell.width = Math.ceil(CELL_W);
    cell.height = Math.ceil(CELL_H);
    const cctx = cell.getContext('2d');
    cctx.drawImage(
      img,
      col * CELL_W, row * CELL_H, CELL_W, CELL_H,
      0, 0, cell.width, cell.height,
    );
    const keyed = keyGreen(cctx.getImageData(0, 0, cell.width, cell.height));
    cctx.putImageData(keyed, 0, 0);
    poses.push(trimCanvas(cell));
  }
  return poses;
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('cannot load ' + src));
    img.src = src;
  });
}

// Loads one fighter's sheet and returns { poses, portrait, scale }.
// portrait is a square canvas cut from the idle pose's head, for the HUD.
//
// scale is UNIFORM for the whole fighter: one sheet pixel maps to the same
// on-screen size in every pose, derived from the idle pose (idle height =
// FIGHTER_DRAW_H). Never fit each pose's own trimmed box to a fixed height:
// the sheet draws each pose at a different cell fill, so per-pose fitting
// inflated wide poses — the KO pose drew 3x wider than idle — and the
// character visibly grew and shrank between poses. A lying pose is
// naturally short and wide at the same scale; that is correct, not a bug.
export async function loadFighterSprites(def) {
  const img = await loadImage(def.sheet);
  const poses = sliceSheet(img);
  const idle = poses[POSES.idle];
  const scale = FIGHTER_DRAW_H / idle.canvas.height;
  const portrait = document.createElement('canvas');
  portrait.width = 120;
  portrait.height = 120;
  const pctx = portrait.getContext('2d');
  // Head lives in the top ~40% of the idle sprite; crop that region.
  const headH = Math.floor(idle.canvas.height * 0.42);
  const headW = Math.min(idle.canvas.width, headH * 1.15);
  const hx = Math.max(0, Math.floor(idle.anchorX - headW / 2));
  pctx.drawImage(idle.canvas, hx, 0, headW, headH, 0, 0, 120, 120);
  return { poses, portrait, scale };
}

export async function loadStage(src) {
  return loadImage(src);
}

// Draw one trimmed pose so its feet land on (x, groundY). Facing left
// mirrors the sprite. scale multiplies the fighter's uniform scale.
export function drawPose(ctx, sprite, poseIndex, x, groundY, facingRight, scale = 1, alpha = 1) {
  const pose = sprite.poses[poseIndex];
  if (!pose) return;
  const s = sprite.scale * scale;
  const w = pose.canvas.width * s;
  const h = pose.canvas.height * s;
  const ax = pose.anchorX * s;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, groundY);
  if (!facingRight) ctx.scale(-1, 1);
  ctx.drawImage(pose.canvas, -ax, -h, w, h);
  ctx.restore();
}

// Same, but the pose hangs in the air: its feet sit at groundY - lift.
export function drawPoseLifted(ctx, sprite, poseIndex, x, groundY, lift, facingRight, scale = 1, alpha = 1) {
  drawPose(ctx, sprite, poseIndex, x, groundY - lift, facingRight, scale, alpha);
}
