'use client';
import { useEffect, useRef } from 'react';
import { useStill } from '@/components/still';

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

/**
 * Life on Gió's shore, in one animation loop (like the home hero's). Weather: every few seconds a gust of wind, normal
 * or strong, from the left or the right bends the palm and flutters the umbrella, tips and hurries the balloon and the
 * clouds, quickens the waves and draws ripples on the bay and grains of sand along the beach. Creatures: the crab
 * scuttles to and fro and ducks into its hole when the pointer comes near or Gió flies or hops close; a leaping fish throws a ring and drops
 * where it lands, and if Gió is close she is startled; the starfish curls when touched (in CSS). The sign-in buttons: while
 * one is hovered or focused Gió wiggles and the balloon rises a little; when one is pressed the balloon lifts off and Gió
 * jumps for joy while the page loads; after an error the crab waves its claws. Things to poke (a tap or a click): the chest
 * opens and sparkles, the balloon drifts up and comes back, and the palm shakes a coconut loose that drops and makes the crab jump.
 * It writes only the `translate`, `rotate`, `scale` and `opacity` properties and the playback rate of animations, so it sits
 * beside the transforms they use. It stops while the scene is off-screen or hidden (at night), and it never starts with
 * reduced motion. Decoration: nothing here is the only way to learn anything.
 */
export function ShoreLife({ error }: { error: boolean }) {
  const mark = useRef<HTMLSpanElement>(null);
  const still = useStill();
  useEffect(() => (still ? undefined : liveShore(mark.current, error)), [error, still]);
  return <span ref={mark} hidden />;
}

function liveShore(mark: HTMLElement | null, error: boolean) {
  const day = mark?.closest<HTMLElement>('.sea-day');
  const scene = mark?.closest<HTMLElement>('.sea-scene');
  const section = mark?.closest('section');
  if (!day || !scene || !section) return;

  const one = <T extends Element>(selector: string) => day.querySelector<T>(selector);
  const palm = one<SVGElement>('.is-palm');
  const fronds = one<SVGElement>('.is-fronds');
  const canopy = one<SVGElement>('.is-canopy');
  const chest = one<SVGElement>('.is-chest');
  const pearl = one<SVGElement>('.is-pearl');
  const coconut = one<SVGElement>('.is-coconut');
  const play = one<HTMLElement>('[data-shore=play]');
  const crab = one<SVGElement>('.is-crab');
  const body = one<SVGElement>('.is-crab-body');
  const hole = one<SVGElement>('.is-hole');
  const balloon = one<HTMLElement>('[data-shore=balloon]');
  const tilt = balloon?.querySelector<SVGElement>('svg') ?? null;
  const ripples = one<HTMLElement>('[data-shore=ripples]');
  const specks = one<HTMLElement>('[data-shore=specks]');
  const leaps = [...day.querySelectorAll<HTMLElement>('.sea-leap')];
  const gio = () => [...scene.querySelectorAll<HTMLElement>('[aria-label^="Play with"]')].find((b) => b.offsetWidth > 0) ?? null;
  const animations = (selector?: string) => (selector ? [...day.querySelectorAll(selector)].flatMap((e) => e.getAnimations()) : day.getAnimations({ subtree: true }).filter((a) => (a as CSSAnimation).animationName === 'sea-drift'));
  const rates = new Map<string, number>();
  const rate = (key: string, value: number, list: Animation[]) => {
    if (Math.abs((rates.get(key) ?? 1) - value) < 0.05) return;
    rates.set(key, value);
    list.forEach((a) => a.updatePlaybackRate(value));
  };

  let visible = true;
  const watch = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
  watch.observe(section);

  let pointer: { x: number; y: number } | null = null;
  const move = (e: PointerEvent) => (pointer = { x: e.clientX, y: e.clientY });
  const gone = () => (pointer = null);
  section.addEventListener('pointermove', move);
  section.addEventListener('pointerleave', gone);
  let leavingAt = 0;
  const submit = () => {
    leavingAt = performance.now();
    scene.dataset.leaving = 'true';
  };
  // coming back to the page (the back button) must not leave the balloon gone
  const back = (e: PageTransitionEvent) => {
    if (!e.persisted) return;
    leavingAt = 0;
    delete scene.dataset.leaving;
  };
  section.addEventListener('submit', submit);
  addEventListener('pageshow', back);

  const timers: ReturnType<typeof setTimeout>[] = [];
  const spawn = (parent: HTMLElement, css: string, className: string, html = '') => {
    const e = document.createElement('span');
    e.className = `${className} pointer-events-none absolute`;
    e.style.cssText = css;
    e.innerHTML = html;
    e.addEventListener('animationend', () => e.remove());
    parent.append(e);
  };
  /** a ring and a few drops where a fish lands, and a start for Gió if she is close */
  const splash = (x: number, y: number, size: number) => {
    if (!ripples) return;
    const at = ripples.getBoundingClientRect();
    const left = clamp(x - at.left, 6, at.width - 6);
    const top = clamp(y - at.top, 4, at.height - 4);
    spawn(ripples, `left:${left - 13 * size}px;top:${top - 4 * size}px;width:${26 * size}px;height:${8 * size}px;border:1.500px solid #fff;border-radius:50%`, 'sh-ring');
    for (let i = 0; i < 4; i++) {
      spawn(ripples, `left:${left}px;top:${top - 2}px;width:3px;height:3px;border-radius:50%;background:#fff;--dx:${(Math.random() - 0.5) * 36}px;animation-delay:${i * 0.04}s`, 'sh-drop');
    }
    const g = gio()?.getBoundingClientRect();
    if (g && Math.hypot(x - (g.left + g.width / 2), y - (g.top + g.height / 2)) < Math.min(day.clientWidth * 0.26, 150)) {
      scene.dataset.startle = 'true';
      timers.push(setTimeout(() => delete scene.dataset.startle, 950));
    }
  };

  // things to poke
  let palmAt = 0;
  let balloonAt = 0;
  let coconutBusy = false;
  const sparkle = (from: Element) => {
    if (!play) return;
    const at = from.getBoundingClientRect();
    const box = play.getBoundingClientRect();
    const x = at.left + at.width / 2 - box.left;
    const y = at.top + at.height / 2 - box.top;
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + Math.random() * 0.5;
      const far = between(26, 52);
      spawn(play, `left:${x - 6}px;top:${y - 6}px;--dx:${Math.cos(angle) * far}px;--dy:${Math.sin(angle) * far - 14}px;animation-delay:${i * 0.03}s`, 'sh-spark', '<svg viewBox="0 0 10 10" width="12" height="12"><path d="M5 0l1.400 3.600L10 5l-3.600 1.400L5 10l-1.400-3.600L0 5l3.600-1.400z" fill="#ffd166" stroke="#14213d" stroke-width="0.700" stroke-linejoin="round"/></svg>');
    }
  };
  const openChest = () => {
    chest?.animate([{ scale: '1 1' }, { scale: '1.14 0.84' }, { scale: '0.95 1.12' }, { scale: '1 1' }], { duration: 520, easing: 'ease-out' });
    pearl?.animate([{ translate: '0 0' }, { translate: '0 -9px', offset: 0.35 }, { translate: '0 -9px', offset: 0.7 }, { translate: '0 0' }], { duration: 1200, easing: 'ease-in-out' });
    if (chest) sparkle(chest);
  };
  const jumpCrab = () => body?.animate([{ translate: '0 0' }, { translate: '0 -9px', offset: 0.4 }, { translate: '0 0' }], { duration: 480, easing: 'ease-out' });
  const shakePalm = () => {
    palmAt = performance.now();
    if (!coconut || coconutBusy) return;
    coconutBusy = true;
    const ms = 1500;
    const fall = coconut.animate(
      [
        { translate: '0 0', opacity: 1, offset: 0, easing: 'ease-in' },
        { translate: '0 37px', opacity: 1, offset: 0.4 },
        { translate: '0 30px', opacity: 1, offset: 0.55, easing: 'ease-in' },
        { translate: '0 37px', opacity: 1, offset: 0.68 },
        { translate: '0 37px', opacity: 1, offset: 0.9 },
        { translate: '0 37px', opacity: 0, offset: 1 },
      ],
      { duration: ms },
    );
    timers.push(setTimeout(jumpCrab, ms * 0.4));
    fall.onfinish = () => {
      // a new coconut grows where it hung
      coconut.animate([{ opacity: 0, scale: '0.3' }, { opacity: 1, scale: '1' }], { duration: 700, easing: 'ease-out' });
      coconutBusy = false;
    };
  };
  const poke = (e: PointerEvent) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    if (t.closest('.is-chest')) openChest();
    else if (t.closest('.is-palm')) shakePalm();
    else if (t.closest('[data-shore=balloon] svg')) balloonAt = performance.now();
  };
  day.addEventListener('pointerdown', poke);
  day.dataset.play = 'true';

  let wind = 0;
  let gust: { dir: number; power: number; end: number } | null = null;
  let next = performance.now() + 2200 + Math.random() * 1800; // the first gust comes soon, so a visitor sees it
  let rippleDue = 0;
  let speckDue = 0;
  let crabX = 0;
  let crabGoal = 0;
  let wanderAt = performance.now() + 1500;
  let hideUntil = 0;
  let hide = 0;
  let lift = 0;
  const sorryUntil = error ? performance.now() + 3500 : 0;
  const progress = new Map<HTMLElement, number>();
  let gioAt: { x: number; y: number } | null = null;
  let looked = 0;
  let eager = false;
  let last = performance.now();
  let raf = 0;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || document.hidden || !day.offsetParent) return;

    // the weather: it builds fast, flutters while it blows and dies away more slowly
    if (!gust && now > next) {
      const strong = Math.random() < 0.4;
      gust = { dir: Math.random() < 0.5 ? 1 : -1, power: strong ? 1 : 0.6, end: now + (strong ? 4200 : 2800) + Math.random() * 1400 };
    }
    if (gust && now > gust.end) {
      gust = null;
      next = now + 4000 + Math.random() * 6000;
    }
    const goal = gust ? gust.dir * gust.power * (0.88 + 0.12 * Math.sin(now / 170)) : 0;
    wind += (goal - wind) * (1 - Math.exp(-dt * (gust ? 2.4 : 1.1)));
    if (Math.abs(wind) < 0.003) wind = 0;
    const strength = Math.abs(wind);

    // a shaken palm swings and settles
    const kick = palmAt ? Math.sin((now - palmAt) / 75) * Math.exp(-(now - palmAt) / 550) : 0;
    if (palm) palm.style.rotate = `${(wind * 3 + kick * 3).toFixed(2)}deg`;
    if (fronds) fronds.style.rotate = `${(wind * 8 + Math.sin(now / 110) * strength * 4 + kick * 9).toFixed(2)}deg`;
    if (canopy) canopy.style.rotate = `${(wind * 6 + Math.sin(now / 90) * strength * 3).toFixed(2)}deg`;
    const lean = gio();
    if (lean) lean.style.rotate = `${(wind * 6).toFixed(2)}deg`;
    rate('drift', clamp(1 + wind * 9, -8, 10), animations());
    rate('wave', 1 + strength * 4.5, animations('.sea-wave'));

    // ripples on the bay and sand along the beach, as many as the wind is strong
    if (ripples && strength > 0.12) {
      rippleDue += dt * strength * 9;
      while (rippleDue >= 1) {
        rippleDue -= 1;
        const dir = Math.sign(wind);
        spawn(ripples, `top:${12 + Math.random() * 70}%;left:${Math.random() * 90}%;--dx:${dir * (60 + strength * 160)}px;animation-duration:${(1.8 - strength * 0.6).toFixed(2)}s`, 'wd-ripple', `<svg viewBox="0 0 30 6" width="${16 + Math.random() * 14}" height="5" style="${dir < 0 ? 'scale:-1 1;' : ''}fill:none;stroke:#fff;stroke-width:1.600;stroke-linecap:round"><path d="M1 4q7-5 14 0t14-1"/></svg>`);
      }
    }
    if (specks && strength > 0.2) {
      speckDue += dt * strength * 12;
      while (speckDue >= 1) {
        speckDue -= 1;
        spawn(specks, `top:${15 + Math.random() * 75}%;left:${Math.random() * 90}%;width:3px;height:3px;border-radius:50%;background:#e6c27e;--dx:${Math.sign(wind) * (50 + strength * 140)}px;animation-duration:${(1.3 - strength * 0.4).toFixed(2)}s`, 'wd-ripple');
      }
    }

    // the sign-in buttons: hovered or focused (looked at ten times a second), then pressed
    if (now - looked > 100) {
      looked = now;
      eager = !!section.querySelector('form button:is(:hover, :focus-visible)');
      if (eager) scene.dataset.eager = 'true';
      else delete scene.dataset.eager;
    }
    if (balloon) {
      // a tapped balloon drifts up and comes back (a half turn of a sine over 2.8 s)
      const since = now - balloonAt;
      const bob = balloonAt && since < 2800 ? -75 * Math.sin((Math.PI * since) / 2800) : 0;
      const target = leavingAt ? -170 : (eager ? -9 : 0) + bob;
      lift += (target - lift) * (1 - Math.exp(-dt * (leavingAt ? 1.3 : 3)));
      balloon.style.translate = `0 ${lift.toFixed(1)}px`;
      balloon.style.opacity = String(leavingAt ? clamp(1 + lift / 150, 0, 1) : 1);
      if (tilt) tilt.style.rotate = `${(wind * 12 + (eager ? Math.sin(now / 260) * 4 : 0) + (balloonAt ? Math.sin(since / 120) * 8 * Math.exp(-since / 900) : 0)).toFixed(2)}deg`;
    }

    // the crab: it scuttles about and ducks into its hole when the pointer or Gió comes near; after an error it waves its claws
    if (crab && body && hole) {
      const at = crab.getBoundingClientRect();
      const cx = at.left + at.width / 2;
      const cy = at.top + at.height / 2;
      const reach = clamp(day.clientWidth * 0.1, 36, 70);
      let scared = !!pointer && Math.hypot(pointer.x - cx, pointer.y - cy) < reach;
      // Gió frightens it only while she moves (flying or hopping): sitting on her perch, even close by, she does not
      const g = gio()?.getBoundingClientRect();
      if (g) {
        const gx = g.left + g.width / 2;
        const gy = g.top + g.height / 2;
        const moving = gioAt ? Math.hypot(gx - gioAt.x, gy - gioAt.y) / Math.max(dt, 0.001) > 40 : false;
        gioAt = { x: gx, y: gy };
        if (moving && Math.hypot(gx - cx, gy - cy) < reach * 1.6) scared = true;
      }
      if (scared) hideUntil = now + 1400;
      const hidden = now < hideUntil && now > sorryUntil;
      hide += ((hidden ? 1 : 0) - hide) * (1 - Math.exp(-dt * (hidden ? 9 : 2.5)));
      body.style.scale = String((1 - hide * 0.92).toFixed(3));
      body.style.opacity = hide > 0.97 ? '0' : '1';
      hole.style.opacity = String(Math.min(1, hide * 1.5).toFixed(2));
      if (!hidden && hide < 0.2 && now > wanderAt) {
        crabGoal = between(-24, 10);
        wanderAt = now + between(2500, 6000);
      }
      if (now < sorryUntil) crabGoal = 0;
      crabX += (crabGoal - crabX) * (1 - Math.exp(-dt * 1.4));
      const walking = Math.abs(crabGoal - crabX) > 1.5 && hide < 0.2;
      crab.style.translate = `${crabX.toFixed(2)}px ${(walking ? Math.sin(now / 55) * 0.6 : 0).toFixed(2)}px`;
      body.style.rotate = now < sorryUntil ? `${(Math.sin(now / 90) * 9).toFixed(1)}deg` : '';
    }

    // fish: a ring and drops where each lands
    for (const leap of leaps) {
      const p = leap.getAnimations()[0]?.effect?.getComputedTiming().progress ?? 0;
      const before = progress.get(leap) ?? p;
      progress.set(leap, p);
      if (before < 0.5 && p >= 0.5) {
        const r = leap.getBoundingClientRect();
        splash(r.left + r.width / 2, r.bottom - 2, Math.max(0.8, r.width / 28));
      }
    }
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    timers.forEach(clearTimeout);
    section.removeEventListener('pointermove', move);
    section.removeEventListener('pointerleave', gone);
    section.removeEventListener('submit', submit);
    day.removeEventListener('pointerdown', poke);
    delete day.dataset.play;
    [chest, pearl, coconut].forEach((e) => e?.getAnimations().forEach((a) => a.cancel()));
    removeEventListener('pageshow', back);
    day.querySelectorAll('.wd-ripple, .sh-ring, .sh-drop, .sh-spark').forEach((e) => e.remove());
    [palm, fronds, canopy, crab, body, hole, balloon, tilt].forEach((e) => e && (e.style.translate = e.style.rotate = e.style.scale = e.style.opacity = ''));
    const lean = gio();
    if (lean) lean.style.rotate = '';
    delete scene.dataset.eager;
    delete scene.dataset.leaving;
    delete scene.dataset.startle;
    animations().forEach((a) => a.updatePlaybackRate(1));
    animations('.sea-wave').forEach((a) => a.updatePlaybackRate(1));
  };
}
