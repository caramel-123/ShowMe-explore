// Moving hints for steps that are not a plain click: slide, swipe, press and hold, double-click, move the pointer.
// Used by the overlay (on the real screen) and by the step card (small demo).
//   drawHint(box, { kind, x, y, dx, dy, label, small })   x,y = where it starts; dx,dy = how far it moves
//   clearHint(box)
// Drawing the same hint again does nothing, so the movement never restarts while ShowMe re-checks the screen.
(() => {
  const css = document.createElement('style');
  css.textContent = `
.hint{position:absolute;width:0;height:0;pointer-events:none}
.hint .finger{position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#FFD60A,#FF8A00);box-shadow:0 1px 5px rgba(0,0,0,.35)}
.hint .halo{position:absolute;left:-22px;top:-22px;width:44px;height:44px;overflow:visible}
.hint .halo circle{fill:none;stroke-width:4;stroke-linecap:round}
.hint .ripple{position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;border:3px solid #FF8A00;box-sizing:border-box;opacity:0}
.hint .label{position:absolute;white-space:nowrap;background:#1c1c1e;color:#fff;font:650 13px/1 -apple-system,system-ui,sans-serif;padding:7px 11px;border-radius:999px;box-shadow:0 1px 6px rgba(0,0,0,.4)}`;
  document.head.appendChild(css);
  const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const loop = (el, frames, ms) => el.animate(frames, { duration: ms, iterations: Infinity, easing: 'linear' });
  const E = 'cubic-bezier(.45,0,.25,1)';

  window.clearHint = box => { box.dataset.hint = ''; box.replaceChildren(); };
  window.drawHint = (box, h) => {
    const key = JSON.stringify(h); if (box.dataset.hint === key) return;
    clearHint(box); box.dataset.hint = key;
    const root = document.createElement('div'); root.className = 'hint'; root.style.left = h.x + 'px'; root.style.top = h.y + 'px'; box.appendChild(root);
    const add = html => { root.insertAdjacentHTML('beforeend', html); return root.lastElementChild; };
    const len = Math.hypot(h.dx || 0, h.dy || 0), still = calm();

    if (h.kind === 'slide' || h.kind === 'swipe') {
      const ms = h.kind === 'swipe' ? 1700 : 2200, lanes = h.kind === 'swipe' ? [-17, 17] : [0]; // a swipe uses two fingers
      lanes.forEach(off => {
        const finger = add('<div class="finger"></div>'), end = `translate(${h.dx || 0}px,${h.dy || 0}px)`;
        finger.style.marginLeft = -off * (h.dy || 0) / (len || 1) + 'px'; finger.style.marginTop = off * (h.dx || 0) / (len || 1) + 'px'; // two fingers sit side by side
        if (still) { finger.style.transform = end; return; }
        // press down, move, rest, fade, start again
        loop(finger, [
          { offset: 0, opacity: 0, transform: 'scale(1.35)' }, { offset: .12, opacity: 1, transform: 'scale(1)' }, { offset: .2, opacity: 1, transform: 'scale(1)', easing: E },
          { offset: .7, opacity: 1, transform: end }, { offset: .86, opacity: 1, transform: end }, { offset: .96, opacity: 0, transform: end }, { offset: 1, opacity: 0, transform: end }], ms);
      });
    } else if (h.kind === 'hold') {
      // the ring fills up while the dot stays pressed
      const C = 2 * Math.PI * 20;
      const halo = add(`<svg class="halo" viewBox="0 0 44 44"><circle cx="22" cy="22" r="20" stroke="rgba(0,0,0,.35)"/><circle class="fill" cx="22" cy="22" r="20" stroke="#FF8A00" stroke-dasharray="${C}" transform="rotate(-90 22 22)"/></svg>`);
      const dot = add('<div class="finger"></div>');
      if (!still) {
        loop(halo.querySelector('.fill'), [{ offset: 0, strokeDashoffset: C }, { offset: .15, strokeDashoffset: C }, { offset: .8, strokeDashoffset: 0 }, { offset: 1, strokeDashoffset: 0 }], 2200);
        loop(dot, [{ offset: 0, transform: 'scale(1.2)' }, { offset: .15, transform: 'scale(.86)' }, { offset: .88, transform: 'scale(.86)' }, { offset: 1, transform: 'scale(1.2)' }], 2200);
      }
    } else if (h.kind === 'double') {
      // two quick taps, then a pause
      const r1 = add('<div class="ripple"></div>'), r2 = add('<div class="ripple"></div>'), dot = add('<div class="finger"></div>');
      if (!still) {
        loop(dot, [[0, 1], [.12, .74], [.22, 1], [.32, .74], [.42, 1], [1, 1]].map(([offset, s]) => ({ offset, transform: `scale(${s})` })), 1700);
        [[r1, .12], [r2, .32]].forEach(([r, t]) => loop(r, [{ offset: 0, opacity: 0, transform: 'scale(1)' }, { offset: t, opacity: .9, transform: 'scale(1)' }, { offset: t + .3, opacity: 0, transform: 'scale(2.2)' }, { offset: 1, opacity: 0, transform: 'scale(2.2)' }], 1700));
      }
    } else if (h.kind === 'move') {
      const m = add('<div class="finger"></div>'), end = `translate(${h.dx}px,${h.dy}px)`;
      if (still) m.style.transform = end;
      else loop(m, [{ offset: 0, opacity: 0, transform: 'none' }, { offset: .15, opacity: 1, transform: 'none', easing: E }, { offset: .65, opacity: 1, transform: end }, { offset: .86, opacity: 1, transform: end }, { offset: 1, opacity: 0, transform: end }], 2000);
    }
    if (h.label) {
      // words under the movement, or above it when there is no room
      const l = add('<div class="label"></div>'); l.textContent = h.label;
      const W = box.clientWidth || innerWidth, H = box.clientHeight || innerHeight, w = l.offsetWidth, th = l.offsetHeight;
      const midX = h.x + (h.dx || 0) / 2, low = Math.max(h.y, h.y + (h.dy || 0)) + 30, high = Math.min(h.y, h.y + (h.dy || 0)) - 30 - th;
      l.style.left = Math.max(8, Math.min(W - w - 8, midX - w / 2)) - h.x + 'px';
      l.style.top = Math.max(8, low + th > H - 8 ? high : low) - h.y + 'px';
    }
  };
})();
