import * as T from 'three';

// Freeze-frame Photo Mode with free-orbit camera & downloadable framed PNG export.
// +0 GPU draw calls, +0 geometries, +0 persistent textures/canvases (offscreen export canvas
// is immediately zeroed to 0x0 after toBlob/toDataURL so iOS/desktop RAM stays untouched).

export function createPhotoMode({
  canvas,
  camera,
  overlay,
  world,
  getPlayer,
  getPlaceName,
  getClockText,
  renderNow,
  onToggle,
  onSnap,
}) {
  let active = false;
  let framed = true;
  let orbitYaw = 0;
  let orbitPitch = 0.16;
  let orbitDist = 7.5;
  let fov = 52;
  let panX = 0;
  let panY = 1.6;
  let panZ = 0;
  let anchorX = 0;
  let anchorY = 0;
  let anchorZ = 0;
  let prevFov = 57;
  let drag = null;
  const activePointers = new Map();
  let pinchDist = 0;
  let flashTimer = 0;
  const keys = new Set();

  const btnSnap = overlay?.querySelector('#photo-snap');
  const btnFrame = overlay?.querySelector('#photo-frame');
  const btnReset = overlay?.querySelector('#photo-reset');
  const btnExit = overlay?.querySelector('#photo-exit');
  const fovInput = overlay?.querySelector('#photo-fov');
  const fovLabel = overlay?.querySelector('#photo-fov-val');
  const statusEl = overlay?.querySelector('#photo-status');
  const flashEl = overlay?.querySelector('#photo-flash');

  function syncUi() {
    if (!overlay) return;
    overlay.hidden = !active;
    if (btnFrame) btnFrame.setAttribute('aria-pressed', String(framed));
    if (fovInput) fovInput.value = String(Math.round(fov));
    if (fovLabel) fovLabel.textContent = `${Math.round(fov)}°`;
  }

  function resetOrbit(yawHint = 0) {
    const p = getPlayer();
    anchorX = p.x;
    anchorY = p.y;
    anchorZ = p.z;
    orbitYaw = yawHint + Math.PI * 0.15;
    orbitPitch = 0.16;
    orbitDist = 7.5;
    panX = 0;
    panY = 1.6;
    panZ = 0;
    fov = 52;
    syncUi();
  }

  function enter(yawHint = 0) {
    if (active) return;
    active = true;
    prevFov = camera.fov;
    keys.clear();
    drag = null;
    activePointers.clear();
    pinchDist = 0;
    if (document.pointerLockElement) document.exitPointerLock?.();
    resetOrbit(yawHint);
    document.body.classList.add('photo-mode');
    const isCoarse = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches;
    if (statusEl) statusEl.textContent = isCoarse ? 'Drag to orbit · Pinch to zoom · Tap Snap PNG' : 'Drag to orbit · Scroll zoom · WASD/QE move · Space snap';
    onToggle?.(true);
    syncUi();
  }

  function exit() {
    if (!active) return;
    active = false;
    keys.clear();
    drag = null;
    activePointers.clear();
    pinchDist = 0;
    camera.fov = prevFov;
    camera.updateProjectionMatrix();
    document.body.classList.remove('photo-mode');
    onToggle?.(false);
    syncUi();
  }

  function toggle(yawHint = 0) {
    if (active) exit();
    else enter(yawHint);
  }

  function step(dt) {
    if (!active) return;
    const stepDt = Math.min(0.05, Math.max(0, dt || 0.016));
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 13 : 6.5) * stepDt;
    const fwdX = -Math.sin(orbitYaw);
    const fwdZ = -Math.cos(orbitYaw);
    const rightX = Math.cos(orbitYaw);
    const rightZ = -Math.sin(orbitYaw);
    if (keys.has('KeyW') || keys.has('ArrowUp')) { panX += fwdX * speed; panZ += fwdZ * speed; }
    if (keys.has('KeyS') || keys.has('ArrowDown')) { panX -= fwdX * speed; panZ -= fwdZ * speed; }
    if (keys.has('KeyD') || keys.has('ArrowRight')) { panX += rightX * speed; panZ += rightZ * speed; }
    if (keys.has('KeyA') || keys.has('ArrowLeft')) { panX -= rightX * speed; panZ -= rightZ * speed; }
    if (keys.has('KeyE')) panY += speed * 0.75;
    if (keys.has('KeyQ')) panY -= speed * 0.75;
    panX = T.MathUtils.clamp(panX, -18, 18);
    panZ = T.MathUtils.clamp(panZ, -18, 18);
    panY = T.MathUtils.clamp(panY, 0.35, 22);

    if (flashTimer > 0) {
      flashTimer = Math.max(0, flashTimer - stepDt);
      if (flashEl) flashEl.style.opacity = String(flashTimer * 3.2);
    }
  }

  function applyCamera() {
    if (!active) return false;
    if (Math.abs(camera.fov - fov) > 0.05) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    const tx = anchorX + panX;
    const tz = anchorZ + panZ;
    const ty = Math.max(world.ground(tx, tz) + 0.4, anchorY + panY);
    const cosP = Math.cos(orbitPitch);
    const ex = tx + Math.sin(orbitYaw) * cosP * orbitDist;
    const ez = tz + Math.cos(orbitYaw) * cosP * orbitDist;
    const ey = Math.max(world.ground(ex, ez) + 0.45, ty + Math.sin(orbitPitch) * orbitDist);
    camera.position.set(ex, ey, ez);
    camera.lookAt(tx, ty, tz);
    return true;
  }

  function triggerDownload(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function snap() {
    if (!active) return null;
    // Render a fresh frame directly onto the WebGL drawing buffer right before capture
    renderNow();
    const w = canvas.width || 1280;
    const h = canvas.height || 720;
    const pad = framed ? Math.round(Math.min(w, h) * 0.036) : 0;
    const footer = framed ? Math.round(Math.max(46, Math.min(w, h) * 0.095)) : 0;

    const out = document.createElement('canvas');
    out.width = w + pad * 2;
    out.height = h + pad + footer;
    const ctx = out.getContext('2d');
    if (!ctx) {
      out.width = 0;
      out.height = 0;
      return null;
    }

    if (framed) {
      ctx.fillStyle = '#12151a';
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(canvas, pad, pad, w, h);
      ctx.strokeStyle = 'rgba(207, 185, 145, 0.55)';
      ctx.lineWidth = Math.max(1.5, pad * 0.07);
      ctx.strokeRect(pad - 0.5, pad - 0.5, w + 1, h + 1);

      const place = getPlaceName?.() || 'Purdue Campus';
      const clockStr = getClockText?.() || '';
      const baseY = pad + h + footer * 0.56;
      const fontSize = Math.max(13, Math.round(footer * 0.30));

      ctx.fillStyle = '#cfb991';
      ctx.font = `700 ${fontSize}px system-ui, -apple-system, sans-serif`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('PURDUE AFTER RAIN', pad, baseY - fontSize * 0.38);

      ctx.fillStyle = '#d7dce3';
      ctx.font = `500 ${Math.round(fontSize * 0.82)}px system-ui, -apple-system, sans-serif`;
      ctx.fillText(`${place}  ·  West Lafayette, IN`, pad, baseY + fontSize * 0.48);

      if (clockStr) {
        ctx.fillStyle = '#9aa4b2';
        ctx.font = `600 ${Math.round(fontSize * 0.78)}px ui-monospace, SFMono-Regular, monospace`;
        ctx.textAlign = 'right';
        ctx.fillText(clockStr, out.width - pad, baseY + fontSize * 0.08);
      }
    } else {
      ctx.drawImage(canvas, 0, 0, w, h);
    }

    const slug = (getPlaceName?.() || 'campus').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'campus';
    const filename = `purdue-after-rain-${slug}.png`;
    let dataUrl = null;
    try {
      dataUrl = out.toDataURL('image/png');
      triggerDownload(dataUrl, filename);
    } catch {}
    // Immediately reclaim temporary 2D canvas backing store (crucial on mobile/iOS)
    out.width = 0;
    out.height = 0;

    flashTimer = 0.28;
    if (flashEl) flashEl.style.opacity = '0.85';
    if (statusEl) statusEl.textContent = `Saved ${filename}`;
    onSnap?.(filename);
    return filename;
  }

  // Event wiring (strictly gated on active === true so gameplay inputs are untouched)
  canvas.addEventListener('pointerdown', e => {
    if (!active || e.button !== 0) return;
    canvas.setPointerCapture?.(e.pointerId);
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 1) {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      pinchDist = 0;
    } else if (activePointers.size === 2) {
      drag = null;
      const [a, b] = [...activePointers.values()];
      pinchDist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (!active || !activePointers.has(e.pointerId)) return;
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      const [a, b] = [...activePointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist > 4 && d > 4) {
        orbitDist = T.MathUtils.clamp(orbitDist * (pinchDist / d), 2.2, 34);
      }
      pinchDist = d;
      return;
    }
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    drag.x = e.clientX;
    drag.y = e.clientY;
    orbitYaw -= dx * 0.0055;
    orbitPitch = T.MathUtils.clamp(orbitPitch + dy * 0.0045, -0.35, 1.25);
  });
  const endDrag = e => {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) pinchDist = 0;
    if (activePointers.size === 1) {
      const [[id, pt]] = [...activePointers.entries()];
      drag = { id, x: pt.x, y: pt.y };
    } else if (drag && drag.id === e.pointerId) {
      drag = null;
    }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);
  canvas.addEventListener('wheel', e => {
    if (!active) return;
    e.preventDefault();
    orbitDist = T.MathUtils.clamp(orbitDist + e.deltaY * 0.015, 2.2, 34);
  }, { passive: false });

  addEventListener('keydown', e => {
    if (!active) return;
    if (e.code === 'Escape' || e.code === 'KeyO') {
      e.preventDefault();
      e.stopImmediatePropagation();
      exit();
      return;
    }
    if (e.code === 'Space' && !e.repeat) {
      e.preventDefault();
      e.stopImmediatePropagation();
      snap();
      return;
    }
    keys.add(e.code);
  }, true);
  addEventListener('keyup', e => {
    if (keys.size) keys.delete(e.code);
  });

  btnSnap?.addEventListener('click', () => snap());
  btnFrame?.addEventListener('click', () => { framed = !framed; syncUi(); });
  btnReset?.addEventListener('click', () => resetOrbit(0));
  btnExit?.addEventListener('click', () => exit());
  fovInput?.addEventListener('input', () => {
    fov = T.MathUtils.clamp(Number(fovInput.value) || 52, 30, 82);
    syncUi();
  });

  syncUi();

  return {
    get active() { return active; },
    enter,
    exit,
    toggle,
    step,
    applyCamera,
    snap,
    state: () => ({ active, framed, fov, orbitDist, orbitYaw, orbitPitch }),
  };
}
