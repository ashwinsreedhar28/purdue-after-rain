import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Gumball Alley ("The Delight of Accomplishment" by Tom Torluemke, 2012)
// Authentic Chauncey Village pedestrian alleyway between:
// - West wall: 314 W State St (Underground Printing, OSM 116427226), east face x = 440.1, z = 461.6..501.3
// - East wall: 308 W State St (Where Else? / Brothers, OSM 116427249), west face x = 443.7..444.0, z = 501.9..462.2
//
// Referenced directly against Tom Torluemke's dual-wall master artwork (chauncey2-2.jpg) and on-site
// Gumball Alley photography (acrylic-on-brick murals, windowless painted walls, concrete floor with
// central metal trench drain grating, painted downspouts & rainbow electrical conduits, north sunburst
// steel service door, gas meters, State St & rear bollards, timber north utility pole, and overhead
// festoon string lights).
//
// Performance: 2 draw calls daytime / 3 dusk-night (~1.8k tris), 1 CanvasTexture (2048x1024),
// distance-culled outside Chauncey (+0 tris / +0 draw calls at Engineering Fountain, Bell Tower, WALC, PMU, Mackey).

const UNDERGROUND_ID = 116427226;
const WHERE_ELSE_ID = 116427249;

function tierRangeSq(tier) {
  if (tier === 0 || tier === 'Low') return 135 * 135;
  if (tier === 2 || tier === 'High') return 215 * 215;
  return 175 * 175;
}

// Overlay authentic historic West Lafayette painted brick coursing & subtle mortar relief
// so the murals read as real acrylic-on-brick (like Tom Torluemke's installation) instead of flat wallpaper.
function overlayBrickTexture(ctx, x0, y0, w, h) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, w, h);
  ctx.clip();

  const rowH = 6;
  const brickW = 18;
  // Horizontal mortar courses
  ctx.fillStyle = 'rgba(20, 16, 14, 0.14)';
  for (let y = y0; y < y0 + h; y += rowH) {
    ctx.fillRect(x0, y, w, 1.15);
  }
  // Subtle sunlit top lip on brick courses
  ctx.fillStyle = 'rgba(255, 250, 240, 0.055)';
  for (let y = y0 + 1; y < y0 + h; y += rowH) {
    ctx.fillRect(x0, y, w, 1);
  }
  // Staggered vertical head joints & subtle per-brick kiln value variation
  ctx.fillStyle = 'rgba(18, 14, 12, 0.12)';
  for (let row = 0; row * rowH < h; row++) {
    const yy = y0 + row * rowH;
    const off = (row & 1) ? brickW * 0.5 : 0;
    for (let x = x0 + off; x < x0 + w; x += brickW) {
      ctx.fillRect(x, yy, 1.0, rowH);
    }
  }
  // Soft ground splash / subtle urban brick weathering at very bottom edge
  const splash = ctx.createLinearGradient(0, y0 + h - 38, 0, y0 + h);
  splash.addColorStop(0, 'rgba(32, 28, 24, 0)');
  splash.addColorStop(1, 'rgba(28, 24, 20, 0.22)');
  ctx.fillStyle = splash;
  ctx.fillRect(x0, y0 + h - 38, w, 38);

  // Top parapet masonry weathering
  const topShadow = ctx.createLinearGradient(0, y0, 0, y0 + 18);
  topShadow.addColorStop(0, 'rgba(22, 18, 16, 0.24)');
  topShadow.addColorStop(1, 'rgba(22, 18, 16, 0)');
  ctx.fillStyle = topShadow;
  ctx.fillRect(x0, y0, w, 18);

  ctx.restore();
}

// Helper: draw scalloped hills / wave mounds along a horizontal span
function drawScallops(ctx, xStart, xEnd, baseY, radius, colors, invert = false) {
  const step = radius * 1.72;
  let idx = 0;
  for (let x = xStart; x <= xEnd + radius; x += step) {
    ctx.fillStyle = colors[idx % colors.length];
    ctx.beginPath();
    if (!invert) {
      ctx.arc(x, baseY, radius, Math.PI, 0, false);
      ctx.lineTo(x + radius, baseY + radius);
      ctx.lineTo(x - radius, baseY + radius);
    } else {
      ctx.arc(x, baseY, radius, 0, Math.PI, false);
      ctx.lineTo(x - radius, baseY - radius);
      ctx.lineTo(x + radius, baseY - radius);
    }
    ctx.closePath();
    ctx.fill();
    idx++;
  }
}

// Helper: draw serrated sawtooth wave crest
function drawSawtooth(ctx, xStart, xEnd, yTop, yBot, toothW, toothH, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(xStart, yBot);
  ctx.lineTo(xStart, yTop);
  for (let x = xStart; x < xEnd; x += toothW) {
    ctx.quadraticCurveTo(x + toothW * 0.5, yTop + toothH, x + toothW, yTop);
  }
  ctx.lineTo(xEnd, yBot);
  ctx.closePath();
  ctx.fill();
}

// =========================================================================
// WEST WALL MURAL (Underground Printing east wall, x = 440.135, facing +X)
// Left (u=0) = South / State Street (z = 501.3) -> Right (u=1) = North / Rear Alley (z = 461.6)
// Faithful to Tom Torluemke's "The Delight of Accomplishment" bottom strip + site photos.
// =========================================================================
function paintWestWall(ctx, W, H) {
  const px = u => u * W;
  const py = v => v * H; // v = 0 top (roof), v = 1 bottom (concrete)

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, H);
  ctx.clip();

  // --- 1. Large Master Color-Block Fields (Sky & Landscape Grounds) ---
  // Zone 1 (u = 0.00..0.28): Cerulean sky + lush green campus hillside
  const sky1 = ctx.createLinearGradient(0, 0, 0, py(0.55));
  sky1.addColorStop(0, '#2a7eb3');
  sky1.addColorStop(1, '#4caad0');
  ctx.fillStyle = sky1;
  ctx.fillRect(0, 0, px(0.285), H);

  // Zone 2 (u = 0.285..0.58): Luminous lemon/canary yellow field (matches mural_1.jpg & chauncey2-2)
  ctx.fillStyle = '#ddd042';
  ctx.fillRect(px(0.285), 0, px(0.295), H);

  // Zone 3 (u = 0.58..0.81): Warm tangerine-orange upper sky + vivid grass-green middle wall (mural_3.jpg)
  const orangeSky = ctx.createLinearGradient(px(0.58), 0, px(0.84), 0);
  orangeSky.addColorStop(0, '#e39028');
  orangeSky.addColorStop(1, '#e06324');
  ctx.fillStyle = orangeSky;
  ctx.fillRect(px(0.58), 0, px(0.24), py(0.42));
  ctx.fillStyle = '#2d9927';
  ctx.fillRect(px(0.58), py(0.36), px(0.24), py(0.64));

  // Zone 4 (u = 0.81..1.00): Burnt-orange/ochre upper + deep crimson barn + sunburst north corner (mural_0.jpeg)
  ctx.fillStyle = '#dd6f2c';
  ctx.fillRect(px(0.81), 0, px(0.19), py(0.42));
  ctx.fillStyle = '#c42721';
  ctx.fillRect(px(0.81), py(0.35), px(0.12), py(0.65));
  ctx.fillStyle = '#df8d2b';
  ctx.fillRect(px(0.90), py(0.54), px(0.065), py(0.46));

  // --- 2. Zone 1 Motifs: Stylized Leaf/Fish, Green Hills, Diagonal Pencil & Polka-Dot Blue Wave (mural_5.jpg) ---
  // Lush green mound behind pencil
  ctx.fillStyle = '#329638';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, py(0.42));
  ctx.quadraticCurveTo(px(0.06), py(0.34), px(0.11), py(0.55));
  ctx.quadraticCurveTo(px(0.14), py(0.06), px(0.21), py(0.24));
  ctx.quadraticCurveTo(px(0.25), py(0.48), px(0.285), py(0.62));
  ctx.lineTo(px(0.285), H);
  ctx.closePath();
  ctx.fill();

  // Left cream/gold curved fish-vessel with blue waves & terracotta crest
  ctx.fillStyle = '#b94426';
  ctx.beginPath();
  ctx.ellipse(px(0.044), py(0.26), px(0.022), py(0.12), -0.18, 0, Math.PI * 2);
  ctx.fill();
  const bowlGrad = ctx.createLinearGradient(px(0.02), py(0.36), px(0.10), py(0.70));
  bowlGrad.addColorStop(0, '#e3cb5e');
  bowlGrad.addColorStop(1, '#f3efe0');
  ctx.fillStyle = bowlGrad;
  ctx.beginPath();
  ctx.moveTo(px(0.02), py(0.37));
  ctx.lineTo(px(0.112), py(0.37));
  ctx.quadraticCurveTo(px(0.105), py(0.62), px(0.066), py(0.73));
  ctx.quadraticCurveTo(px(0.025), py(0.62), px(0.02), py(0.37));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1d448f';
  ctx.lineWidth = 5;
  for (const wy of [0.40, 0.45]) {
    ctx.beginPath();
    for (let wx = 0.022; wx <= 0.108; wx += 0.014) {
      ctx.quadraticCurveTo(px(wx + 0.007), py(wy + 0.022), px(wx + 0.014), py(wy));
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#181a1c';
  ctx.beginPath(); ctx.arc(px(0.044), py(0.53), 5, 0, Math.PI * 2); ctx.fill();

  // Cobalt-blue wave with white polka dots (mural_5.jpg right)
  ctx.fillStyle = '#1f53b5';
  ctx.beginPath();
  ctx.moveTo(px(0.285), py(0.14));
  ctx.quadraticCurveTo(px(0.215), py(0.34), px(0.215), py(0.65));
  ctx.quadraticCurveTo(px(0.225), py(0.82), px(0.285), py(0.90));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2f0e8';
  for (const [dx, dy, rx, ry] of [
    [0.245, 0.50, 0.009, 0.016], [0.268, 0.56, 0.010, 0.018],
    [0.236, 0.62, 0.008, 0.015], [0.258, 0.66, 0.010, 0.018],
    [0.244, 0.75, 0.009, 0.016], [0.272, 0.79, 0.009, 0.015],
  ]) {
    ctx.beginPath(); ctx.ellipse(px(dx), py(dy), px(rx), py(ry), -0.15, 0, Math.PI * 2); ctx.fill();
  }

  // Iconic Purdue Education Diagonal Yellow Pencil + Geometric Hand (mural_5.jpg)
  ctx.save();
  ctx.translate(px(0.155), py(0.49));
  ctx.rotate(-0.74);
  ctx.fillStyle = '#f3aa24';
  ctx.fillRect(-px(0.092), -py(0.022), px(0.175), py(0.044));
  // Sharpened cream wood tip & black graphite lead
  ctx.fillStyle = '#eee6d2';
  ctx.beginPath();
  ctx.moveTo(-px(0.092), -py(0.022));
  ctx.lineTo(-px(0.118), 0);
  ctx.lineTo(-px(0.092), py(0.022));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#17191c';
  ctx.beginPath();
  ctx.moveTo(-px(0.109), -py(0.008));
  ctx.lineTo(-px(0.118), 0);
  ctx.lineTo(-px(0.109), py(0.008));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Coral/ochre geometric grasping fingers + striped palm oval
  ctx.fillStyle = '#e56f24';
  ctx.beginPath(); ctx.ellipse(px(0.174), py(0.32), px(0.032), py(0.032), -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e3b25a';
  ctx.beginPath(); ctx.ellipse(px(0.138), py(0.43), px(0.012), py(0.08), 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9c5a32';
  ctx.beginPath(); ctx.ellipse(px(0.156), py(0.56), px(0.022), py(0.032), 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#dfd062';
  ctx.beginPath(); ctx.ellipse(px(0.205), py(0.53), px(0.034), py(0.105), 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#202426'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(px(0.194), py(0.44)); ctx.lineTo(px(0.194), py(0.62));
  ctx.moveTo(px(0.214), py(0.44)); ctx.lineTo(px(0.214), py(0.62));
  ctx.stroke();

  // Dark rising hill silhouette on left of Zone 2
  ctx.fillStyle = '#161819';
  ctx.beginPath();
  ctx.moveTo(px(0.285), H);
  ctx.lineTo(px(0.285), py(0.42));
  ctx.quadraticCurveTo(px(0.31), py(0.42), px(0.32), py(0.55));
  ctx.quadraticCurveTo(px(0.345), py(0.70), px(0.42), py(0.86));
  ctx.lineTo(px(0.42), H);
  ctx.closePath();
  ctx.fill();

  // White faceted diamond/gem at boundary of Zone 1 & Zone 2 (drawn cleanly on top, mural_5.jpg)
  ctx.fillStyle = '#f4f2ea';
  ctx.strokeStyle = '#181a1c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(px(0.285), py(0.61));
  ctx.lineTo(px(0.304), py(0.73));
  ctx.lineTo(px(0.285), py(0.85));
  ctx.lineTo(px(0.266), py(0.73));
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px(0.285), py(0.65)); ctx.lineTo(px(0.295), py(0.73));
  ctx.lineTo(px(0.285), py(0.81)); ctx.lineTo(px(0.275), py(0.73)); ctx.closePath();
  ctx.stroke();

  // Black sawtooth horizon & green/white scalloped base in Zone 1 (mural_2.jpg)
  drawSawtooth(ctx, 0, px(0.285), py(0.76), py(0.92), 26, 16, '#141717');
  drawScallops(ctx, 0, px(0.285), py(0.96), 44, ['#6cb236', '#a2c93a', '#f2f0e6', '#2b8a34']);

  // Blue eye accent & concentric orange/yellow/teal target sun (mural_1.jpg left)
  ctx.fillStyle = '#539ec7';
  ctx.beginPath(); ctx.ellipse(px(0.352), py(0.18), px(0.028), py(0.065), 0, 0, Math.PI * 2); ctx.fill();
  for (const [r, col] of [[0.032, '#e38025'], [0.022, '#e4bc3b'], [0.012, '#4f8db2']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px(0.395), py(0.19), px(r), 0, Math.PI * 2); ctx.fill();
  }

  // Sweeping white geometric lower wedge + jagged black-outlined white crowns (mural_1.jpg)
  ctx.fillStyle = '#f2f1eb';
  ctx.beginPath();
  ctx.moveTo(px(0.43), py(0.45));
  ctx.lineTo(px(0.53), py(0.36));
  ctx.quadraticCurveTo(px(0.51), py(0.75), px(0.43), py(0.88));
  ctx.closePath();
  ctx.fill();
  // Red pebbles inside white wedge
  ctx.fillStyle = '#d13426';
  for (const [rx, ry] of [[0.458, 0.72], [0.448, 0.78], [0.468, 0.80]]) {
    ctx.beginPath(); ctx.ellipse(px(rx), py(ry), px(0.008), py(0.012), 0, 0, Math.PI * 2); ctx.fill();
  }
  // White jagged W-crown outlines (prominent in mural_1.jpg!)
  ctx.fillStyle = '#f4f2ec';
  ctx.strokeStyle = '#181a1d';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(px(0.418), py(0.22));
  ctx.quadraticCurveTo(px(0.440), py(0.12), px(0.460), py(0.22));
  ctx.lineTo(px(0.448), py(0.36));
  ctx.lineTo(px(0.438), py(0.26));
  ctx.lineTo(px(0.428), py(0.36));
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(px(0.502), py(0.18));
  ctx.lineTo(px(0.515), py(0.26));
  ctx.lineTo(px(0.525), py(0.16));
  ctx.lineTo(px(0.538), py(0.28));
  ctx.lineTo(px(0.548), py(0.18));
  ctx.lineTo(px(0.540), py(0.35));
  ctx.lineTo(px(0.505), py(0.35));
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // Warm brown/ochre curved mountain arch + huge sweeping white crescent
  const ochreArc = ctx.createLinearGradient(px(0.51), py(0.22), px(0.60), py(0.88));
  ochreArc.addColorStop(0, '#a66230');
  ochreArc.addColorStop(0.5, '#d68f40');
  ochreArc.addColorStop(1, '#5c2618');
  ctx.fillStyle = ochreArc;
  ctx.beginPath();
  ctx.moveTo(px(0.50), py(0.84));
  ctx.quadraticCurveTo(px(0.535), py(0.14), px(0.59), py(0.32));
  ctx.lineTo(px(0.64), py(0.92));
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f5f3ee';
  ctx.beginPath();
  ctx.moveTo(px(0.578), py(0.13));
  ctx.quadraticCurveTo(px(0.618), py(0.56), px(0.665), py(0.90));
  ctx.lineTo(px(0.625), py(0.90));
  ctx.quadraticCurveTo(px(0.585), py(0.56), px(0.558), py(0.15));
  ctx.closePath();
  ctx.fill();

  // Diagonal royal-blue spear cutting across Zone 2 -> Zone 3 (mural_1.jpg & chauncey2-2)
  ctx.fillStyle = '#2552b8';
  ctx.beginPath();
  ctx.moveTo(px(0.428), py(0.46));
  ctx.lineTo(px(0.585), py(0.30));
  ctx.lineTo(px(0.715), py(0.33));
  ctx.lineTo(px(0.585), py(0.39));
  ctx.closePath();
  ctx.fill();
  // Red/green quartered orb on the spear (mural_1.jpg bottom right!)
  ctx.save();
  ctx.translate(px(0.50), py(0.41));
  ctx.fillStyle = '#cf2a24'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2f9638';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 18, 0, Math.PI / 2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 18, Math.PI, Math.PI * 1.5); ctx.closePath(); ctx.fill();
  ctx.restore();

  // --- 4. Zone 3 Motifs: Stylized Family on Vivid Green Wall (mural_3.jpg) ---
  // Sweeping black wave & blue semicircle above the family
  ctx.fillStyle = '#4ba1c7';
  ctx.beginPath(); ctx.arc(px(0.648), py(0.28), px(0.036), -Math.PI / 2, Math.PI / 2); ctx.fill();
  ctx.fillStyle = '#15171a';
  ctx.beginPath();
  ctx.moveTo(px(0.72), py(0.30));
  ctx.quadraticCurveTo(px(0.78), py(0.38), px(0.835), py(0.16));
  ctx.lineTo(px(0.865), py(0.32));
  ctx.quadraticCurveTo(px(0.80), py(0.48), px(0.72), py(0.42));
  ctx.closePath();
  ctx.fill();

  // Golden-yellow child silhouette (left of family, mural_3.jpg)
  ctx.fillStyle = '#e7be2c';
  ctx.beginPath();
  ctx.roundRect(px(0.684), py(0.52), px(0.028), py(0.38), 16);
  ctx.fill();
  ctx.beginPath(); ctx.arc(px(0.698), py(0.49), px(0.012), 0, Math.PI * 2); ctx.fill();

  // Tall geometric stylized parents (white, black, coral-pink, terracotta-brown, mural_3.jpg)
  ctx.fillStyle = '#17191c';
  ctx.fillRect(px(0.722), py(0.32), px(0.034), py(0.58));
  ctx.fillStyle = '#f4f2ec';
  ctx.beginPath();
  ctx.moveTo(px(0.718), py(0.36)); ctx.lineTo(px(0.742), py(0.36));
  ctx.lineTo(px(0.735), py(0.90)); ctx.lineTo(px(0.718), py(0.90));
  ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(px(0.733), py(0.27), px(0.013), 0, Math.PI * 2); ctx.fill();
  // Partner figure in coral-pink, red & white
  ctx.fillStyle = '#e8959a';
  ctx.beginPath();
  ctx.moveTo(px(0.752), py(0.40)); ctx.lineTo(px(0.778), py(0.40));
  ctx.lineTo(px(0.770), py(0.66)); ctx.lineTo(px(0.746), py(0.66));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d12c26';
  ctx.beginPath();
  ctx.moveTo(px(0.772), py(0.44)); ctx.lineTo(px(0.788), py(0.62)); ctx.lineTo(px(0.768), py(0.66));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f2ec';
  ctx.beginPath();
  ctx.moveTo(px(0.758), py(0.64)); ctx.lineTo(px(0.784), py(0.64));
  ctx.lineTo(px(0.775), py(0.92)); ctx.lineTo(px(0.762), py(0.92));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9a5426';
  ctx.fillRect(px(0.742), py(0.66), px(0.016), py(0.24));

  // --- 5. Zone 4 Motifs: Red House, Blue Eyes, Boat/Fountain, Leaping White Deer & Sunburst (mural_0.jpeg, mural_3.jpg) ---
  // Red house gable & cyan arched window
  ctx.fillStyle = '#cf2a23';
  ctx.beginPath();
  ctx.moveTo(px(0.81), py(0.40));
  ctx.lineTo(px(0.848), py(0.22));
  ctx.lineTo(px(0.892), py(0.40));
  ctx.closePath();
  ctx.fill();
  // Yellow/green chimney tower
  ctx.fillStyle = '#e1c832'; ctx.fillRect(px(0.834), py(0.11), px(0.012), py(0.17));
  ctx.fillStyle = '#389936'; ctx.fillRect(px(0.846), py(0.11), px(0.010), py(0.17));
  // Cyan arched attic window & green lower diamond door
  ctx.fillStyle = '#48b2d4';
  ctx.beginPath();
  ctx.arc(px(0.848), py(0.35), px(0.009), Math.PI, 0);
  ctx.lineTo(px(0.857), py(0.41)); ctx.lineTo(px(0.839), py(0.41));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#25884a';
  ctx.fillRect(px(0.856), py(0.55), px(0.012), py(0.13));

  // Expressive blue & white almond eyes in orange upper wall (mural_0.jpeg & mural_3.jpg)
  for (const [ex, ey, rx, ry, iris] of [
    [0.884, 0.24, 0.025, 0.072, '#3d98c4'],
    [0.928, 0.14, 0.020, 0.062, '#6d5e55'],
  ]) {
    ctx.fillStyle = '#f3f1ea';
    ctx.beginPath();
    ctx.moveTo(px(ex - rx), py(ey));
    ctx.quadraticCurveTo(px(ex), py(ey - ry * 1.4), px(ex + rx), py(ey));
    ctx.quadraticCurveTo(px(ex), py(ey + ry * 1.4), px(ex - rx), py(ey));
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = iris;
    ctx.beginPath(); ctx.ellipse(px(ex), py(ey), px(rx * 0.48), py(ry * 0.72), 0, 0, Math.PI * 2); ctx.fill();
  }

  // Dark diagonal wedge & warm terracotta brick shadow on red wall (mural_0.jpeg)
  ctx.fillStyle = '#18241d';
  ctx.beginPath();
  ctx.moveTo(px(0.875), py(0.42)); ctx.lineTo(px(0.892), py(0.64)); ctx.lineTo(px(0.870), py(0.64));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8b3e30';
  ctx.fillRect(px(0.892), py(0.32), px(0.036), py(0.34));

  // White/blue boat-fountain + continuous white horizontal beam across north wall (mural_0.jpeg)
  ctx.fillStyle = '#f2f1ec';
  ctx.beginPath();
  ctx.moveTo(px(0.822), py(0.68)); ctx.lineTo(px(0.875), py(0.68));
  ctx.lineTo(px(0.862), py(0.77)); ctx.lineTo(px(0.832), py(0.77));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#48a4c9';
  ctx.fillRect(px(0.836), py(0.70), px(0.026), py(0.042));
  ctx.fillStyle = '#f2f1ec';
  ctx.fillRect(px(0.870), py(0.715), px(0.088), py(0.024));

  // Leaping white deer/fawn silhouette on warm ochre brick (iconic in mural_0.jpeg!)
  ctx.fillStyle = '#f1efe8';
  ctx.beginPath();
  ctx.ellipse(px(0.928), py(0.835), px(0.015), py(0.038), -0.1, 0, Math.PI * 2); // torso
  ctx.fill();
  ctx.fillRect(px(0.935), py(0.755), px(0.008), py(0.065)); // neck & head
  ctx.fillRect(px(0.916), py(0.855), px(0.004), py(0.095)); // hind leg
  ctx.fillRect(px(0.923), py(0.865), px(0.004), py(0.090)); // back leg
  ctx.fillRect(px(0.935), py(0.865), px(0.004), py(0.100)); // front leg
  ctx.fillRect(px(0.941), py(0.860), px(0.004), py(0.092)); // foreleg

  // Dramatic Crimson-Red & Bright-White Radiating Sunburst Stripes at North End (mural_0.jpeg foreground!)
  ctx.save();
  ctx.beginPath();
  ctx.rect(px(0.942), 0, px(0.058), H);
  ctx.clip();
  ctx.fillStyle = '#f4f3ee';
  ctx.fillRect(px(0.942), 0, px(0.058), H);
  const sCx = px(0.962), sCy = py(0.46);
  ctx.fillStyle = '#c81f24';
  for (let i = 0; i < 12; i++) {
    const a0 = (i / 12) * Math.PI * 2;
    const a1 = a0 + Math.PI / 12;
    ctx.beginPath();
    ctx.moveTo(sCx, sCy);
    ctx.lineTo(sCx + Math.cos(a0) * 520, sCy + Math.sin(a0) * 520);
    ctx.lineTo(sCx + Math.cos(a1) * 520, sCy + Math.sin(a1) * 520);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Bottom scalloped hills across Zones 2–3
  drawScallops(ctx, px(0.29), px(0.82), py(0.98), 46, ['#d9a22c', '#f3f1e9', '#2b8a34', '#222624', '#389e48']);

  overlayBrickTexture(ctx, 0, 0, W, H);
  ctx.restore();
}

// =========================================================================
// EAST WALL MURAL (Where Else / Brothers west wall, x = 443.67..443.97, facing -X)
// Left (u=0) = South / State Street (z = 501.9) -> Right (u=1) = North / Rear Alley (z = 462.2)
// Faithful to Tom Torluemke's top strip (right-to-left from State St -> North) + mural_2.jpg & mural_7.jpg.
// =========================================================================
function paintEastWall(ctx, W, H, yOff) {
  const px = u => u * W;
  const py = v => yOff + v * H;
  const ph = v => v * H;

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, yOff, W, H);
  ctx.clip();

  // --- 1. Master Color-Block Backgrounds ---
  // Zone 1 (u = 0.00..0.30, South / State St end — mural_2.jpg right foreground):
  // Lemon-yellow upper sky + warm burnt-orange crenellated building wall
  ctx.fillStyle = '#e7da52';
  ctx.fillRect(0, yOff, px(0.32), ph(0.55));
  ctx.fillStyle = '#de6d2a';
  ctx.fillRect(0, py(0.14), px(0.155), ph(0.62));
  // Crenellated sawtooth top along orange building (top-right of chauncey2-2.jpg)
  ctx.fillStyle = '#e7da52';
  for (let x = 0; x < px(0.155); x += 22) {
    ctx.beginPath();
    ctx.moveTo(x, py(0.10));
    ctx.lineTo(x + 11, py(0.18));
    ctx.lineTo(x + 22, py(0.10));
    ctx.closePath();
    ctx.fill();
  }
  // Small cobalt blue window slit & dark-brown silhouette house
  ctx.fillStyle = '#2d68b8';
  ctx.fillRect(px(0.112), py(0.24), px(0.011), ph(0.10));
  ctx.fillStyle = '#734224';
  ctx.beginPath();
  ctx.moveTo(px(0.068), py(0.76));
  ctx.lineTo(px(0.068), py(0.42));
  ctx.lineTo(px(0.104), py(0.50));
  ctx.lineTo(px(0.104), py(0.64));
  ctx.lineTo(px(0.142), py(0.64));
  ctx.lineTo(px(0.142), py(0.76));
  ctx.closePath(); ctx.fill();
  // Warm brown hill with arched cream portal
  ctx.fillStyle = '#7d4d2c';
  ctx.beginPath();
  ctx.moveTo(px(0.145), py(0.42));
  ctx.lineTo(px(0.185), py(0.24));
  ctx.lineTo(px(0.228), py(0.42));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2e8cc';
  ctx.beginPath();
  ctx.arc(px(0.185), py(0.36), px(0.008), Math.PI, 0);
  ctx.lineTo(px(0.193), py(0.42)); ctx.lineTo(px(0.177), py(0.42));
  ctx.closePath(); ctx.fill();

  // Golden-ochre mid horizontal band across Zones 1–2
  ctx.fillStyle = '#d9a434';
  ctx.fillRect(0, py(0.48), px(0.42), ph(0.28));
  ctx.fillStyle = '#9c4328';
  ctx.fillRect(px(0.14), py(0.42), px(0.26), ph(0.12));

  // Zone 2 & 3 (u = 0.28..0.76): Bright cerulean/sky-blue upper wall (mural_7.jpg!)
  const skyMid = ctx.createLinearGradient(px(0.28), yOff, px(0.78), yOff);
  skyMid.addColorStop(0, '#3a8ec4');
  skyMid.addColorStop(0.45, '#59b4d4');
  skyMid.addColorStop(1, '#2678b5');
  ctx.fillStyle = skyMid;
  ctx.fillRect(px(0.28), yOff, px(0.48), ph(0.76));

  // Zone 4 (u = 0.76..1.00, North / Rear Alley end): Deep cobalt-blue sky + rust Indiana hills
  ctx.fillStyle = '#1b55a4';
  ctx.fillRect(px(0.76), yOff, px(0.24), ph(0.60));
  ctx.fillStyle = '#d8b43b';
  ctx.fillRect(px(0.72), py(0.56), px(0.28), ph(0.22));
  // Rust-red Indiana hills & floating orange ovals
  ctx.fillStyle = '#8b3528';
  ctx.beginPath();
  ctx.moveTo(px(0.74), py(0.58));
  ctx.quadraticCurveTo(px(0.81), py(0.20), px(0.87), py(0.50));
  ctx.quadraticCurveTo(px(0.93), py(0.12), px(1.00), py(0.48));
  ctx.lineTo(px(1.00), py(0.58));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e55c24';
  for (const [ox, oy] of [[0.85, 0.14], [0.91, 0.22], [0.95, 0.12]]) {
    ctx.beginPath(); ctx.ellipse(px(ox), py(oy), px(0.012), ph(0.022), 0, 0, Math.PI * 2); ctx.fill();
  }
  // Sage-cream oval boulder accent
  ctx.fillStyle = '#a2b08d';
  ctx.beginPath(); ctx.ellipse(px(0.82), py(0.59), px(0.036), ph(0.12), -0.05, 0, Math.PI * 2); ctx.fill();

  // --- 2. Zone 2 Motifs: Partner Figure & Red/White Projecting Trumpets ---
  ctx.fillStyle = '#d83a28';
  ctx.beginPath();
  ctx.moveTo(px(0.24), py(0.28)); ctx.lineTo(px(0.38), py(0.24)); ctx.lineTo(px(0.38), py(0.33));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f2ec';
  ctx.beginPath();
  ctx.moveTo(px(0.25), py(0.42)); ctx.lineTo(px(0.39), py(0.36)); ctx.lineTo(px(0.39), py(0.46));
  ctx.closePath(); ctx.fill();
  // Dark arched partner figure + coral-red sun orb
  ctx.fillStyle = '#241f1e';
  ctx.beginPath();
  ctx.arc(px(0.41), py(0.25), px(0.022), Math.PI, 0);
  ctx.lineTo(px(0.432), py(0.52)); ctx.lineTo(px(0.388), py(0.52));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#dd3828';
  ctx.fillRect(px(0.402), py(0.36), px(0.024), ph(0.38));
  ctx.fillStyle = '#ea4f3c';
  ctx.beginPath(); ctx.arc(px(0.442), py(0.32), px(0.015), 0, Math.PI * 2); ctx.fill();

  // --- 3. Zone 3 Iconic Centerpiece (mural_7.jpg): Cascading Teal "Gumball" Circles + Hat Figure w/ Red Heart! ---
  // Warm tan/buff brick panel behind the hat figure's head (mural_7.jpg top)
  ctx.fillStyle = '#c8a678';
  ctx.fillRect(px(0.618), yOff, px(0.095), ph(0.52));

  // Cascading concentric seafoam / teal / olive "gumball" rings (mural_7.jpg center!)
  const circles = [
    [0.478, 0.30, 0.022, '#225e5e'],
    [0.502, 0.34, 0.026, '#2e7c76'],
    [0.528, 0.39, 0.032, '#3d958c'],
    [0.556, 0.45, 0.040, '#5fb5a8'],
    [0.588, 0.51, 0.052, '#7bc8bb'],
  ];
  for (const [cx, cy, r, col] of circles) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px(cx), py(cy), px(r), 0, Math.PI * 2); ctx.fill();
  }
  // Concentric yellow/white/teal bullseye on the largest foreground circle (mural_7.jpg!)
  for (const [r, col] of [[0.036, '#d9ce4a'], [0.025, '#2b6a4e'], [0.016, '#f4f2ec'], [0.007, '#2d7a4a']]) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(px(0.588), py(0.51), px(r), 0, Math.PI * 2); ctx.fill();
  }

  // Stylized figure with brown fedora hat, black circular head, white chest w/ bright RED HEART (mural_7.jpg!)
  // Sweeping white pillar behind left side of figure
  ctx.fillStyle = '#f3f1ec';
  ctx.beginPath();
  ctx.moveTo(px(0.668), yOff);
  ctx.lineTo(px(0.696), yOff);
  ctx.lineTo(px(0.718), py(0.84));
  ctx.lineTo(px(0.678), py(0.84));
  ctx.closePath(); ctx.fill();
  // Red/orange geometric shoulder wedges
  ctx.fillStyle = '#e54b2c';
  ctx.beginPath();
  ctx.moveTo(px(0.658), py(0.42)); ctx.lineTo(px(0.692), py(0.42));
  ctx.lineTo(px(0.698), py(0.66)); ctx.lineTo(px(0.664), py(0.66));
  ctx.closePath(); ctx.fill();
  // Green & white striped lower apron
  ctx.fillStyle = '#2c8e42';
  ctx.beginPath();
  ctx.moveTo(px(0.678), py(0.62)); ctx.lineTo(px(0.728), py(0.62));
  ctx.lineTo(px(0.738), py(0.76)); ctx.lineTo(px(0.676), py(0.76));
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3f1ec';
  for (const su of [0.692, 0.708, 0.722]) ctx.fillRect(px(su), py(0.64), px(0.007), ph(0.10));
  // White chest panel with bold red heart + green stem pointing to the gumball target
  ctx.fillStyle = '#f4f2ec';
  ctx.fillRect(px(0.634), py(0.40), px(0.036), ph(0.24));
  ctx.fillStyle = '#d42624';
  const hx = px(0.652), hy = py(0.51);
  ctx.beginPath();
  ctx.moveTo(hx, hy + 18);
  ctx.bezierCurveTo(hx - 20, hy + 2, hx - 16, hy - 16, hx, hy - 5);
  ctx.bezierCurveTo(hx + 16, hy - 16, hx + 20, hy + 2, hx, hy + 18);
  ctx.closePath(); ctx.fill();
  // Thin green lance connecting heart to target center
  ctx.strokeStyle = '#2d8242'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(px(0.662), py(0.40)); ctx.lineTo(px(0.588), py(0.51)); ctx.stroke();
  // Black circular head & warm brown fedora hat (mural_7.jpg top)
  ctx.fillStyle = '#181a1d';
  ctx.beginPath(); ctx.arc(px(0.658), py(0.21), px(0.017), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7e482c';
  ctx.beginPath();
  ctx.moveTo(px(0.636), py(0.11)); ctx.lineTo(px(0.680), py(0.11));
  ctx.lineTo(px(0.672), py(0.03)); ctx.lineTo(px(0.644), py(0.03));
  ctx.closePath(); ctx.fill();
  ctx.fillRect(px(0.628), py(0.105), px(0.060), ph(0.025));

  // --- 4. Continuous Mint-Green Band, Sawtooth Black Wave & Color-Graded Scalloped Ground Hills (mural_2.jpg, mural_7.jpg) ---
  ctx.fillStyle = '#47b28a';
  ctx.fillRect(0, py(0.72), W, ph(0.10));
  drawSawtooth(ctx, px(0.40), px(0.62), py(0.70), py(0.84), 24, 15, '#15181a');

  // South navy-blue scallops -> mid burgundy/brown -> orange/amber/cream -> north crimson scallops
  drawScallops(ctx, 0, px(0.24), py(0.95), 48, ['#1e3e62', '#264d75', '#1b2d42']);
  drawScallops(ctx, px(0.24), px(0.54), py(0.95), 48, ['#282422', '#6e2824', '#8e3628', '#5c2420']);
  drawScallops(ctx, px(0.54), px(0.78), py(0.95), 48, ['#e38222', '#e8a234', '#ddd5be', '#e07a1e']);
  drawScallops(ctx, px(0.78), W, py(0.95), 48, ['#9a3022', '#70201f', '#541a1c', '#822820']);

  overlayBrickTexture(ctx, 0, yOff, W, H);
  ctx.restore();
}

function makeMuralAtlas() {
  if (typeof document === 'undefined') return null;
  const W = 2048;
  const halfH = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = halfH * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Top half (v_canvas 0..512 => Three.js UV v = 0.5..1.0): West Wall (Underground Printing east face)
  paintWestWall(ctx, W, halfH);
  // Bottom half (v_canvas 512..1024 => Three.js UV v = 0.0..0.5): East Wall (Where Else / Brothers west face)
  paintEastWall(ctx, W, halfH, halfH);

  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = T.ClampToEdgeWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  return tex;
}

// Build a terrain-following vertical mural strip with exact UVs (u=0 south -> u=1 north)
function makeMuralStrip(x0, z0, x1, z1, groundAt, topY, vBot, vTop, faceDir, segs = 16) {
  const pos = [];
  const uv = [];
  const norm = [];
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  // Outward normal into alley: faceDir = +1 for West wall (+X), -1 for East wall (-X)
  let nx = -dz / len;
  let nz = dx / len;
  if (nx * faceDir < 0) {
    nx = -nx;
    nz = -nz;
  }

  for (let i = 0; i < segs; i++) {
    const u0 = i / segs;
    const u1 = (i + 1) / segs;
    const ax = x0 + dx * u0, az = z0 + dz * u0;
    const bx = x0 + dx * u1, bz = z0 + dz * u1;
    const yaBot = groundAt(ax, az) + 0.25;
    const ybBot = groundAt(bx, bz) + 0.25;

    // Two triangles per segment, wound so front faces outward along (nx, 0, nz)
    const triA = [
      [ax, yaBot, az, u0, vBot],
      [bx, ybBot, bz, u1, vBot],
      [bx, topY, bz, u1, vTop],
    ];
    const triB = [
      [ax, yaBot, az, u0, vBot],
      [bx, topY, bz, u1, vTop],
      [ax, topY, az, u0, vTop],
    ];
    // Verify winding against (nx, 0, nz)
    const e1x = bx - ax, e1y = ybBot - yaBot, e1z = bz - az;
    const e2x = bx - ax, e2y = topY - yaBot, e2z = bz - az;
    const cx = e1y * e2z - e1z * e2y;
    const cz = e1x * e2y - e1y * e2x;
    const flip = (cx * nx + cz * nz) < 0;

    for (const tri of [triA, triB]) {
      const ordered = flip ? [tri[0], tri[2], tri[1]] : tri;
      for (const [vx, vy, vz, tu, tv] of ordered) {
        pos.push(vx, vy, vz);
        uv.push(tu, tv);
        norm.push(nx, 0, nz);
      }
    }
  }

  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return geo;
}

function makeCollector() {
  const parts = [];
  function push(geo, color) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    if (g.attributes.uv) g.deleteAttribute('uv');
    const c = new T.Color(color);
    const arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute('color', new T.BufferAttribute(arr, 3));
    parts.push(g);
  }
  function box(w, h, d, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    push(g, color);
  }
  function cyl(rt, rb, h, segs, x, y, z, color, rx = 0, ry = 0, rz = 0) {
    const g = new T.CylinderGeometry(rt, rb, h, segs);
    if (rx) g.rotateX(rx);
    if (ry) g.rotateY(ry);
    if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    push(g, color);
  }
  function sphere(r, sw, sh, x, y, z, color) {
    const g = new T.SphereGeometry(r, sw, sh);
    g.translate(x, y, z);
    push(g, color);
  }
  function merge() {
    if (!parts.length) return null;
    const merged = mergeGeometries(parts);
    for (let i = 0; i < parts.length; i++) parts[i].dispose();
    parts.length = 0;
    return merged;
  }
  return { box, cyl, sphere, merge };
}

export function buildGumballAlley(scene, world) {
  const groundAt = (x, z) => world.ground(x, z);
  const bWest = world.buildings?.find(b => b.id === UNDERGROUND_ID);
  const bEast = world.buildings?.find(b => b.id === WHERE_ELSE_ID);
  const westTop = (bWest ? bWest.top : groundAt(440.1, 480) + 10.4) - 0.04;
  const eastTop = (bEast ? bEast.top : groundAt(443.8, 480) + 11.0) - 0.04;

  const group = new T.Group();
  group.name = 'Gumball Alley (The Delight of Accomplishment)';

  // 1. Dual-sided Tom Torluemke acrylic-on-brick murals (1 draw call total!)
  // West wall: (440.15, 501.25) -> (440.15, 461.65), facing +X (top half of atlas: v = 0.502..0.998)
  // East wall: (443.65, 501.85) -> (443.95, 462.25), facing -X (bottom half of atlas: v = 0.002..0.498)
  const westMuralGeo = makeMuralStrip(440.15, 501.25, 440.15, 461.65, groundAt, westTop, 0.502, 0.998, +1, 16);
  const eastMuralGeo = makeMuralStrip(443.65, 501.85, 443.95, 462.25, groundAt, eastTop, 0.002, 0.498, -1, 16);
  const muralGeo = mergeGeometries([westMuralGeo, eastMuralGeo]);
  westMuralGeo.dispose();
  eastMuralGeo.dispose();

  const muralTex = makeMuralAtlas();
  const muralMat = new T.MeshLambertMaterial({
    ...(muralTex ? { map: muralTex } : {}),
    color: muralTex ? '#ffffff' : '#c87042',
    emissive: new T.Color('#281c10'),
    emissiveIntensity: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const muralMesh = new T.Mesh(muralGeo, muralMat);
  muralMesh.name = 'Gumball Alley Murals';
  muralMesh.castShadow = false;
  muralMesh.receiveShadow = true;
  group.add(muralMesh);

  // 2. Authentic Architectural & Streetscape Details (1 merged draw call!)
  const col = makeCollector();
  const bulbCol = makeCollector();

  // Helper: interpolate east wall X along z = 501.85..462.25
  const eastX = z => 443.65 + ((501.85 - z) / (501.85 - 462.25)) * 0.30;
  const westX = 440.15;

  // (a) Concrete alley pavement & continuous central steel trench drain grating (mural_2.jpg!)
  const floorSegs = 12;
  for (let i = 0; i < floorSegs; i++) {
    const t0 = i / floorSegs;
    const t1 = (i + 1) / floorSegs;
    const z0 = 502.3 - t0 * 40.7;
    const z1 = 502.3 - t1 * 40.7;
    const zm = (z0 + z1) * 0.5;
    const len = Math.abs(z0 - z1);
    const xm = (westX + eastX(zm)) * 0.5;
    const wAlley = eastX(zm) - westX;
    const yW0 = groundAt(westX, z0) + 0.298;
    const yE0 = groundAt(eastX(z0), z0) + 0.298;
    const yW1 = groundAt(westX, z1) + 0.298;
    const yE1 = groundAt(eastX(z1), z1) + 0.298;
    const y0 = (yW0 + yE0) * 0.5;
    const y1 = (yW1 + yE1) * 0.5;
    const ym = (y0 + y1) * 0.5;
    const slope = Math.atan2(y1 - y0, len);
    const roll = Math.atan2(((yE0 + yE1) - (yW0 + yW1)) * 0.5, wAlley);
    const roll0 = Math.atan2(yE0 - yW0, wAlley);
    // Light brushed concrete floor slab (conforms to terrain cross-slope so zero diagonal Z-fighting)
    col.box(wAlley - 0.02, 0.04, len + 0.04, xm, ym - 0.016, zm, i % 2 === 0 ? '#a8aba8' : '#a3a6a3', slope, 0, roll);
    // Subtle transverse expansion seam
    col.box(wAlley - 0.04, 0.008, 0.035, xm, y0 + 0.006, z0, '#787b78', 0, 0, roll0);
    // Iconic narrow central slotted steel trench drain grating running full length of Gumball Alley!
    col.box(0.18, 0.012, len + 0.02, xm, ym + 0.006, zm, '#42464a', slope, 0, roll);
    col.box(0.11, 0.014, len + 0.02, xm, ym + 0.008, zm, '#272a2e', slope, 0, roll);
  }

  // (b) Clean coping caps along both mural rooflines
  col.box(0.24, 0.14, 39.8, westX - 0.04, westTop + 0.04, 481.45, '#8c8377');
  col.box(0.24, 0.14, 39.8, 443.80 + 0.04, eastTop + 0.04, 482.05, '#8c8377', 0, -0.0075, 0);

  // (c) Painted-to-match downspouts, rainbow triple conduits, gas meters & sunburst service door (mural_0..5)
  // West wall south green-and-white downspout (mural_2.jpg & mural_5.jpg)
  {
    const z = 493.8;
    const gy = groundAt(westX, z) + 0.28;
    const hTot = westTop - gy;
    col.cyl(0.055, 0.055, hTot * 0.80, 6, westX + 0.07, gy + hTot * 0.60, z, '#2b9138');
    col.cyl(0.055, 0.055, hTot * 0.22, 6, westX + 0.07, gy + hTot * 0.11, z, '#f1efe8');
    col.box(0.14, 0.12, 0.16, westX + 0.12, gy + 0.12, z, '#f1efe8'); // splash elbow
  }
  // West wall mid rainbow-painted triple electrical conduits (mural_1.jpg!)
  {
    const zBase = 483.2;
    const gy = groundAt(westX, zBase) + 0.28;
    for (let k = 0; k < 3; k++) {
      const cz = zBase - k * 0.26;
      col.cyl(0.038, 0.038, 2.2, 6, westX + 0.055, gy + 1.1, cz, '#f2f1ec');
      col.cyl(0.038, 0.038, 1.4, 6, westX + 0.055, gy + 2.9, cz, '#2256b8');
      col.cyl(0.038, 0.038, 1.8, 6, westX + 0.055, gy + 4.5, cz, '#e3962a');
      col.cyl(0.038, 0.038, 2.6, 6, westX + 0.055, gy + 6.7, cz, '#ded044');
    }
  }
  // West wall gas meter rack at base of green family wall (mural_3.jpg bottom left)
  {
    const z = 473.0;
    const gy = groundAt(westX, z) + 0.28;
    for (let m = 0; m < 3; m++) {
      const mz = z - m * 0.56;
      col.box(0.22, 0.34, 0.28, westX + 0.14, gy + 0.56, mz, '#4a4e50');
      col.cyl(0.028, 0.028, 0.56, 6, westX + 0.14, gy + 0.28, mz, '#333638');
    }
    col.box(0.06, 0.06, 1.85, westX + 0.10, gy + 0.88, z - 0.56, '#2e8f2c');
  }
  // West wall north flush solid red-and-white sunburst metal service door (mural_0.jpeg right foreground!)
  {
    const z = 463.8;
    const gy = groundAt(westX, z) + 0.28;
    col.box(0.06, 2.18, 1.06, westX + 0.03, gy + 1.09, z, '#5a1a1a'); // recessed jamb
    col.box(0.05, 2.10, 0.94, westX + 0.055, gy + 1.05, z, '#c81f24'); // red steel leaf
    col.box(0.055, 1.35, 0.28, westX + 0.06, gy + 1.05, z - 0.08, '#f3f1ec', 0.45, 0, 0); // white sunburst slash
    col.box(0.06, 0.05, 0.16, westX + 0.10, gy + 0.98, z - 0.34, '#cfd4d8'); // brushed steel lever handle
  }
  // East wall painted downspouts (mural_7.jpg blue downspout + mural_2.jpg yellow/green)
  for (const [z, topCol, botCol] of [[474.5, '#3b9cc2', '#47b28a'], [492.5, '#dd7a2c', '#1e3e62']]) {
    const ex = eastX(z);
    const gy = groundAt(ex, z) + 0.28;
    const hTot = eastTop - gy;
    col.cyl(0.05, 0.05, hTot * 0.65, 6, ex - 0.07, gy + hTot * 0.65, z, topCol);
    col.cyl(0.05, 0.05, hTot * 0.35, 6, ex - 0.07, gy + hTot * 0.175, z, botCol);
  }

  // (d) Protective dark-steel pedestrian bollards at BOTH alley mouths (mural_4.jpg & mural_3.jpg)
  const bollardSpecs = [
    [440.95, 502.25], [441.90, 502.30], [442.85, 502.35], // South State St entrance (3 bollards)
    [441.20, 461.75], [442.85, 461.85],                   // North rear alley exit (2 bollards)
  ];
  for (const [bx, bz] of bollardSpecs) {
    const gy = groundAt(bx, bz) + 0.295;
    col.cyl(0.075, 0.082, 0.96, 8, bx, gy + 0.48, bz, '#22262b');
    col.sphere(0.075, 8, 5, bx, gy + 0.96, bz, '#22262b');
    col.cyl(0.080, 0.080, 0.045, 8, bx, gy + 0.78, bz, '#d8c27a'); // subtle reflective collar band
  }

  // (e) Authentic weathered wooden utility pole at north alley entrance w/ yellow guy guard (mural_0.jpeg & mural_4.jpg)
  {
    const px = 443.40, pz = 461.55;
    const gy = groundAt(px, pz) + 0.28;
    col.cyl(0.11, 0.15, 9.6, 8, px, gy + 4.8, pz, '#4a3d33');
    col.box(0.12, 0.14, 1.95, px, gy + 9.2, pz, '#4a3d33');
    // Yellow guy-wire safety sleeve near base (prominent on left of mural_0.jpeg!)
    col.cyl(0.025, 0.025, 2.3, 6, px - 0.18, gy + 1.15, pz + 0.10, '#e5c136', 0, 0, 0.08);
  }

  // (f) Small subtle wall-pack dusk fixtures & overhead festoon string lights zig-zagging down Gumball Alley!
  // Warm Edison party bulbs strung wall-to-wall between y = ground + 5.75m..6.15m
  const stringZ = [500.2, 496.2, 492.2, 488.2, 484.2, 480.2, 476.2, 472.2, 468.2, 464.2];
  for (let i = 0; i < stringZ.length; i++) {
    const za = stringZ[i];
    const zb = i < stringZ.length - 1 ? stringZ[i + 1] : za;
    const ax = i % 2 === 0 ? westX + 0.08 : eastX(za) - 0.08;
    const bx = i % 2 === 0 ? eastX(za) - 0.08 : westX + 0.08;
    const ya = groundAt(ax, za) + 5.85;
    const yb = groundAt(bx, za) + 5.85;
    const bulbs = 5;
    const sag = 0.28;
    // Cross-alley catenary wire + Edison bulbs
    for (let s = 0; s <= bulbs; s++) {
      const t0 = s / (bulbs + 1), t1 = (s + 1) / (bulbs + 1);
      const x0 = ax + (bx - ax) * t0, x1 = ax + (bx - ax) * t1;
      const y0 = ya + (yb - ya) * t0 - Math.sin(t0 * Math.PI) * sag;
      const y1 = ya + (yb - ya) * t1 - Math.sin(t1 * Math.PI) * sag;
      const dx = x1 - x0, dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      const rz = Math.atan2(dy, dx);
      col.box(len, 0.015, 0.015, (x0 + x1) * 0.5, (y0 + y1) * 0.5, za, '#1f2226', 0, 0, rz);
      if (s < bulbs) {
        const xm = x1, ym = y1 - 0.055;
        col.cyl(0.018, 0.018, 0.045, 5, xm, ym + 0.032, za, '#222528'); // socket
        bulbCol.sphere(0.048, 5, 4, xm, ym, za, '#ffd98a');             // glowing Edison bulb
      }
    }
    // Subtle diagonal return guide cable to next span
    if (i < stringZ.length - 1) {
      const dz = zb - za;
      const len = Math.abs(dz);
      const yc = groundAt(bx, (za + zb) * 0.5) + 5.85;
      col.box(0.014, 0.014, len, bx, yc, (za + zb) * 0.5, '#1f2226');
    }
  }

  // Wall-pack dusk security lanterns along east & west masonry (mural_2.jpg)
  for (const [side, wz] of [[1, 494.5], [-1, 485.0], [1, 476.0], [-1, 468.5]]) {
    const wx = side > 0 ? eastX(wz) - 0.10 : westX + 0.10;
    const wy = groundAt(wx, wz) + 4.35;
    col.box(0.18, 0.24, 0.26, wx, wy, wz, '#2d3136');
    bulbCol.box(0.10, 0.14, 0.18, wx - side * 0.06, wy - 0.03, wz, '#ffe3a3');
  }

  // Small dark metal West Lafayette public art plaque near State St west wall entrance
  {
    const pz = 500.3;
    const py = groundAt(westX, pz) + 1.62;
    col.box(0.04, 0.34, 0.48, westX + 0.035, py, pz, '#23262b');
    col.box(0.05, 0.26, 0.40, westX + 0.042, py, pz, '#b89a56');
  }

  const staticGeo = col.merge();
  const staticMat = new T.MeshLambertMaterial({ vertexColors: true });
  const staticMesh = new T.Mesh(staticGeo, staticMat);
  staticMesh.name = 'Gumball Alley Details';
  staticMesh.castShadow = false;
  staticMesh.receiveShadow = true;
  group.add(staticMesh);

  const bulbGeo = bulbCol.merge();
  const bulbMat = new T.MeshBasicMaterial({ color: '#ffd98a', vertexColors: true });
  const bulbMesh = new T.Mesh(bulbGeo, bulbMat);
  bulbMesh.name = 'Gumball Alley String Lights';
  group.add(bulbMesh);

  scene.add(group);

  const anchorX = 442.0;
  const anchorZ = 482.0;

  return function updateGumballAlley(px, pz, tier = 1, active = true, hour = 13) {
    if (!active) {
      group.visible = false;
      return;
    }
    const dx = px - anchorX;
    const dz = pz - anchorZ;
    const inRange = dx * dx + dz * dz < tierRangeSq(tier);
    group.visible = inRange;
    if (!inRange) return;

    const h = ((Number.isFinite(hour) ? hour : 13) % 24 + 24) % 24;
    const dusk = h >= 17.5 || h < 6.5;
    bulbMesh.visible = dusk;
    if (dusk) {
      const intensity = h >= 19.0 || h < 5.5 ? 1.0 : 0.78;
      bulbMat.color.setRGB(1.0 * intensity, 0.85 * intensity, 0.56 * intensity);
      // Warm gentle festoon wall-wash so Tom Torluemke's murals remain vibrant & readable at night
      muralMat.emissiveIntensity = 0.24 * intensity;
    } else {
      muralMat.emissiveIntensity = 0.0;
    }
  };
}
