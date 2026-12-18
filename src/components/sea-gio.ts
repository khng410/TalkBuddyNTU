/**
 * Gió flies free. She steers toward a spot in the sky, and when she gets there picks another: now and then she soars
 * up high, circles for a turn or two, or dives down to skim the water and climbs out again. She banks into her climbs
 * and dives, turns round by narrowing to a line and widening again, beats her wings fast when climbing or flying into
 * the wind and slow when gliding, and is blown about by the gusts of `sea-wind.ts` (it sets `--wind` on the hero).
 * On a wide screen she keeps to the right of the headline and the button; on a phone, below the text. She moves with the `translate` and `rotate`
 * properties, so the bobbing animation inside still works. With reduced motion she rests where the page puts her.
 * While the hero is off-screen or paused she does not move. Decoration.
 */
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
/** a spot in the field, mostly ahead of her in the way she is heading, so she crosses the sky instead of dithering */
const ahead = (x: number, course: number, x0: number, x1: number) => {
  const room = course > 0 ? x1 - x : x - x0;
  const dir = room > 220 && Math.random() < 0.9 ? course : -course;
  const far = dir > 0 ? x1 : x0;
  return clamp(x + dir * between(200, Math.abs(far - x) || 200), x0, x1);
};

export function flightOf(section: HTMLElement | null) {
  if (!section || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fly = section.querySelector<HTMLElement>('[data-fly]');
  const turn = fly?.querySelector<HTMLElement>('[data-wind=gio]');
  const strip = fly?.parentElement;
  const words = section.querySelector<HTMLElement>('[data-wind=words]');
  if (!fly || !turn || !strip) return;
  const wings = () => turn.getAnimations({ subtree: true });

  let visible = true;
  const watch = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
  watch.observe(section);

  let p = { x: 0, y: 0 };
  const v = { x: 60, y: 0 };
  let tx = 0; // the translate applied so far
  let ty = 0;
  let course = 1; // the way she has committed to fly: she changes it only after a while
  let turnedAt = 0;
  let face = 1; // 1 facing right, -1 facing left; passes through 0 while she turns
  let bank = 0;
  let started = false;
  let mode: 'cruise' | 'swoop' | 'circle' = 'cruise';
  let target = { x: 0, y: 0 };
  let until = 0;
  let circle = { x: 0, y: 0, r: 90, a: 0, dir: 1, turns: 0 };
  let beat = 1;
  let last = 0;
  let raf = 0;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || section.dataset.paused === 'true' || !fly.offsetParent) return; // off-screen, paused, or hidden at night

    const S = section.getBoundingClientRect();
    const T = strip.getBoundingClientRect();
    const rect = fly.getBoundingClientRect();
    const base = { x: rect.left + rect.width / 2 - tx, y: rect.top + rect.height / 2 - ty };
    if (!started) {
      p = { x: base.x, y: base.y };
      started = true;
    }
    // the field: to the right of the text on a wide screen, the whole width (less a margin) on a phone, below the text; from the upper sky to just above the waves
    const wide = S.width >= 768;
    const x0 = S.left + S.width * (wide ? 0.46 : 0.14);
    const x1 = S.right - S.width * (wide ? 0.08 : 0.14);
    // on a phone the sky above the greetings is the text, so she keeps below it
    const high = wide || !words ? S.top + (T.top - S.top) * 0.42 : Math.max(S.top + 80, words.getBoundingClientRect().top);
    const low = T.top - rect.height * 0.5 - 6; // her belly nearly touches the water
    const cruiseLow = low - 40;
    const wind = parseFloat(section.style.getPropertyValue('--wind')) || 0;

    const arrive = Math.hypot(target.x - p.x, target.y - p.y) < 36;
    if (mode === 'circle') {
      circle.a += circle.dir * 1.7 * dt;
      circle.turns += (1.7 * dt) / (2 * Math.PI);
      target = { x: circle.x + Math.cos(circle.a) * circle.r, y: circle.y + Math.sin(circle.a) * circle.r * 0.6 };
      if (circle.turns > 1.4) {
        mode = 'cruise';
        until = 0;
      }
    } else if (mode === 'swoop' && arrive) {
      // the bottom of the dive: up and away, fast
      mode = 'cruise';
      target = { x: ahead(p.x, course, x0, x1), y: between(high, cruiseLow) };
      until = now + 4000;
    } else if (mode === 'cruise' && (arrive || now > until)) {
      const roll = Math.random();
      if (roll < 0.22) {
        mode = 'swoop';
        target = { x: ahead(p.x, course, x0, x1), y: low };
        until = now + 6000;
      } else if (roll < 0.4) {
        mode = 'circle';
        circle = { x: between(x0 + 100, x1 - 100), y: between(high + 70, cruiseLow - 50), r: between(70, 110), a: 0, dir: Math.random() < 0.5 ? 1 : -1, turns: 0 };
      } else {
        // a new spot; sometimes right up in the sky
        target = { x: ahead(p.x, course, x0, x1), y: roll < 0.55 ? between(high, high + (cruiseLow - high) * 0.3) : between(high, cruiseLow) };
        until = now + between(4500, 8000);
      }
    }

    const speed = (mode === 'swoop' ? 200 : mode === 'circle' ? 120 : 105) * (wide ? 1 : 0.75);
    const dx = target.x - p.x;
    const dy = target.y - p.y;
    const dist = Math.max(1, Math.hypot(dx, dy));
    // steer toward the target, with a gentle rise and fall as she glides, and the wind on top
    const want = { x: (dx / dist) * speed + wind * 230, y: (dy / dist) * speed + Math.sin(now / 600) * 14 };
    // keep inside the field
    if (p.x < x0) want.x += 120 + (x0 - p.x) * 4;
    if (p.x > x1) want.x -= 120 + (p.x - x1) * 4;
    if (p.y < high - 30) want.y += 80;
    if (p.y > low + 10) want.y -= 120;
    const pull = 1 - Math.exp(-dt * 2.2);
    v.x += (want.x - v.x) * pull;
    v.y += (want.y - v.y) * pull;
    p.x += v.x * dt;
    p.y += v.y * dt;

    // turn round when the other way is the way she is going, by narrowing and widening
    if (Math.abs(v.x) > 60 && Math.sign(v.x) !== course && now - turnedAt > 8000) {
      course = Math.sign(v.x);
      turnedAt = now;
    }
    face += clamp(course - face, -8 * dt, 8 * dt);
    const heading = (Math.atan2(v.y, Math.max(Math.abs(v.x), 40)) * 180) / Math.PI;
    bank += (clamp(heading, -34, 34) * (face < 0 ? -1 : 1) - bank) * (1 - Math.exp(-dt * 5));

    tx = p.x - base.x;
    ty = p.y - base.y;
    fly.style.translate = `${tx.toFixed(1)}px ${ty.toFixed(1)}px`;
    fly.style.rotate = `${bank.toFixed(1)}deg`;
    turn.style.scale = `${face.toFixed(2)} 1`;
    turn.dataset.facing = face < 0 ? '-1' : '1';

    // wings: fast when climbing or against the wind, slow when gliding
    const headwind = Math.max(0, -wind * (face < 0 ? -1 : 1));
    const want_beat = (v.y < -35 ? 1.8 : v.y > 35 ? 0.45 : 1) * (1 + headwind * 1.6);
    if (Math.abs(want_beat - beat) > 0.05) {
      beat += (want_beat - beat) * 0.3;
      wings().forEach((a) => a.updatePlaybackRate(beat));
    }
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    fly.style.translate = fly.style.rotate = turn.style.scale = '';
    wings().forEach((a) => a.updatePlaybackRate(1));
  };
}
