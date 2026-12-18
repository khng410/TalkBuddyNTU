/**
 * Wind, now and then. Every few seconds a gust of a normal or a strong wind blows from the left or the right and dies
 * away. Gió's flight (`sea-gio.ts`) reads the wind and she tips her nose with it, the clouds and mist hurry or slow, the greetings lean, the waves quicken, the boat heels over, and
 * thin streaks of wind cross the sky and curls of ripple slide over the water, which also leans the plants and
 * stirs the jellyfish, the seahorse and the otter (they read `--wind`, set on the hero). It sets only the `translate` and `rotate` properties and the playback rate of
 * animations, so it sits beside the transforms they use. It stops while the hero is off-screen or paused, and it
 * never starts with reduced motion. Decoration.
 */
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function windOf(section: HTMLElement | null) {
  if (!section || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const at = (name: string) => section.querySelector<HTMLElement>(`[data-wind=${name}]`);
  const sky = at('sky');
  const words = at('words');
  const boat = at('boat');
  const turn = at('gio');
  const gio = turn?.querySelector('svg') ?? null;

  const rate = (list: Animation[], value: number) => list.forEach((a) => a.updatePlaybackRate(value));
  const clouds = () => sky?.getAnimations({ subtree: true }).filter((a) => (a as CSSAnimation).animationName === 'sea-drift') ?? [];
  const waves = () => [...section.querySelectorAll('.sea-wave')].flatMap((w) => w.getAnimations());

  // ripples on the surface of the water, driven along by the wind: short white curls that slide and fade
  const surface = at('surface');
  const ripple = (dir: number, strength: number) => {
    if (!surface) return;
    const r = document.createElement('span');
    r.className = 'wd-ripple pointer-events-none absolute';
    r.style.cssText = `top:${15 + Math.random() * 65}%;left:${Math.random() * 90}%;--dx:${dir * (80 + strength * 280 + Math.random() * 80)}px;animation-duration:${(1.9 - strength * 0.7).toFixed(2)}s`;
    r.innerHTML = `<svg viewBox="0 0 30 6" width="${20 + Math.random() * 18}" height="5" style="${dir < 0 ? 'scale:-1 1;' : ''}fill:none;stroke:#fff;stroke-width:1.600;stroke-linecap:round"><path d="M1 4q7-5 14 0t14-1"/></svg>`;
    r.addEventListener('animationend', () => r.remove());
    surface.append(r);
  };

  const streaks = (dir: number, count: number) => {
    if (!sky) return;
    const width = sky.getBoundingClientRect().width;
    for (let i = 0; i < count; i++) {
      const streak = document.createElement('span');
      streak.className = 'wd-streak pointer-events-none absolute';
      streak.style.cssText = `top:${8 + Math.random() * 52}%;left:${dir > 0 ? -12 : 100}%;--dx:${dir * width * 1.25}px;animation-delay:${i * 0.22}s`;
      streak.innerHTML = `<svg viewBox="0 0 120 20" width="${90 + Math.random() * 60}" height="16" style="${dir < 0 ? 'scale:-1 1;' : ''}fill:none;stroke:var(--cloud);stroke-width:2.2;stroke-linecap:round"><path d="M2 12q20-12 40 0t40 0t36-5"/><path d="M20 17q16-6 32 0t30-2" opacity=".6"/></svg>`;
      streak.addEventListener('animationend', () => streak.remove());
      sky.append(streak);
    }
  };

  let visible = true;
  const watch = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
  watch.observe(section);

  let gust: { dir: number; power: number; end: number } | null = null;
  let next = performance.now() + 2500 + Math.random() * 2000; // the first one comes soon, so a visitor sees it
  let wind = 0; // -1 (strong, to the left) to 1 (strong, to the right)
  let calm = true;
  let last = 0;
  let raf = 0;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!visible || section.dataset.paused === 'true') return;

    if (!gust && now > next) {
      const strong = Math.random() < 0.4;
      gust = { dir: Math.random() < 0.5 ? 1 : -1, power: strong ? 1 : 0.6, end: now + (strong ? 4200 : 2800) + Math.random() * 1400 };
      streaks(gust.dir, strong ? 12 : 5);
    }
    if (gust && now > gust.end) {
      gust = null;
      next = now + 4000 + Math.random() * 6000;
    }
    // it builds quickly, flutters while it blows, and dies away more slowly
    const goal = gust ? gust.dir * gust.power * (0.88 + 0.12 * Math.sin(now / 170)) : 0;
    wind += (goal - wind) * (1 - Math.exp(-dt * (gust ? 2.4 : 1.1)));
    if (!gust && Math.abs(wind) < 0.003) {
      if (!calm) {
        calm = true;
        wind = 0;
        section.style.setProperty('--wind', '0');
        [gio, words, boat].forEach((e) => e && (e.style.translate = e.style.rotate = ''));
        rate(clouds(), 1);
        rate(waves(), 1);
      }
      return;
    }
    calm = false;
    section.style.setProperty('--wind', wind.toFixed(3)); // the animals in the water read it

    const strength = Math.abs(wind);
    if (strength > 0.12 && Math.random() < strength * 0.9) ripple(Math.sign(wind), strength);
    if (gio && turn) {
      // which way she faces is set by her flight (sea-gio.ts); the wind behind her tips her nose down, in her face tips it up
      const behind = wind * (Number(turn.dataset.facing) || 1); // > 0: the wind is at her back
      gio.style.rotate = `${(behind > 0 ? behind * 12 : behind * 26).toFixed(1)}deg`;
    }
    rate(clouds(), clamp(1 + wind * 9, -8, 10));
    rate(waves(), 1 + strength * 4.5);
    if (words) words.style.translate = `${(wind * 70).toFixed(1)}px 0`;
    if (boat) boat.style.rotate = `${(wind * 14).toFixed(1)}deg`;
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    watch.disconnect();
    sky?.querySelectorAll('.wd-streak').forEach((e) => e.remove());
    surface?.querySelectorAll('.wd-ripple').forEach((e) => e.remove());
    section.style.removeProperty('--wind');
    [gio, words, boat].forEach((e) => e && (e.style.translate = e.style.rotate = ''));
  };
}
