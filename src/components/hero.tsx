/** The top of the home page: one wide sea, from the sky with the greetings down to the sand. */
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { signInWithGoogle } from '@/app/login/actions';
import { HeroAnimals } from './hero-animals';
import { Leapers, Meteors, Roost } from './night';
import { Gull } from './gull';
import { SkyBands, WoodCloud } from './hero-sky';
import { Branch, Fan, Fish, Wave, Weed } from './ocean-scene';
import { Shell, Starfish } from './sea-strip';
import { SeaFar, SeaNear } from './sea-depth';
import { flightOf } from './sea-gio';
import { windOf } from './sea-wind';
import { SkyWords } from './sky-words';
import { useStill } from './still';
import { SubmitButton } from './submit';
import { Button } from './ui/button';
import { Boat } from './voyage';

type Words = { title: string[]; lead: string; signIn: string; go: string; pause: string; play: string; seeClasses: string };

export function Hero({ t, signedIn, coming }: { t: Words; signedIn: boolean; coming: boolean }) {
  const [paused, setPaused] = useState(false);
  const scene = useRef<HTMLElement>(null);
  const still = useStill();
  useEffect(() => (still ? undefined : windOf(scene.current)), [still]);
  useEffect(() => (still ? undefined : flightOf(scene.current)), [still]);
  return (
    <section ref={scene} data-paused={paused} className="sea-scene sea-hero relative isolate -mt-6 flex overflow-hidden min-h-[min(calc(100svh-3.6rem),36rem)] md:min-h-[min(calc(100svh-3.6rem),54rem)] flex-col bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)] text-[var(--sky-text)]">
      {/* a woodblock outline for the scenery, so it sits in the same print as the animals */}
      <svg width="0" height="0" aria-hidden="true" className="absolute">
        <filter id="ink-outline" x="-8%" y="-8%" width="116%" height="116%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="1.2" result="grown" />
          <feFlood floodColor="#14213d" result="ink" />
          <feComposite in="ink" in2="grown" operator="in" result="line" />
          <feMerge>
            <feMergeNode in="line" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>
      <div aria-hidden="true" data-wind="sky" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="sea-stars absolute inset-x-0 top-0 h-2/3" />
        <Meteors className="top-0 h-2/3" />
        <SkyBands />
        <span className="sea-sun sea-glow absolute top-4 right-5 size-11 rounded-full bg-[var(--sun)] ring-2 ring-[var(--sky-text)]/70 outline-2 outline-offset-4 outline-[var(--sun)]/45 md:top-3 md:right-[3%] md:size-14 xl:top-6 xl:size-20" />
        {/* on a wide screen the clouds keep to the right half of the sky, so they never cross the headline */}
        <div className="absolute inset-y-0 right-0 left-0 overflow-hidden md:left-[48%] md:[mask-image:linear-gradient(to_right,transparent,#000_16%)]">
          <div className="sea-drift absolute inset-0 [animation-duration:70s]">
            <WoodCloud className="top-3 left-[46%] w-24 md:top-[8%] md:left-[20%] md:w-48" />
          </div>
          <div className="sea-drift absolute inset-0 [animation-delay:-30s] [animation-duration:95s]">
            <WoodCloud className="top-[44%] left-[10%] hidden w-28 opacity-90 md:block" />
          </div>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-5xl flex-1 content-center items-center px-4 pt-3 pb-24 md:grid-cols-[1.15fr_1fr] md:gap-8 md:pt-6 md:pb-20">
        <div className="relative md:-top-[50px] motion-safe:animate-in fade-in slide-in-from-left-6 duration-700">
          <h1 className="mt-3 mb-3 text-balance text-[26px] leading-tight min-[360px]:text-[31.6px] sm:text-[38px] lg:mt-6 lg:text-[50px]">
            {t.title[0]}
            <br />
            {t.title[1]}
          </h1>
          <p className="max-w-md text-base font-semibold sm:text-lg">{t.lead}</p>
          {signedIn ? (
            <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 mt-3 h-12 rounded-full px-6 text-base font-bold shadow-lg">
              <Link href="/meetings">{t.go}</Link>
            </Button>
          ) : (
            <form action={signInWithGoogle} className="mt-3 mb-0">
              <SubmitButton look="cta" className="h-12 rounded-full px-6 text-base shadow-lg">{t.signIn}</SubmitButton>
            </form>
          )}
          {/* the quiet things come after the main action: a way to look around first, and the motion control */}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            {coming && (
              <a href="#coming" className="focus-visible:ring-ring/50 rounded-sm text-sm font-semibold underline underline-offset-4 outline-none hover:no-underline focus-visible:ring-2">
                {t.seeClasses}
              </a>
            )}
            <Button size="sm" variant="outline" className="gap-1.5 rounded-full border-[var(--sky-text)]/40 bg-white/70 px-3 text-[var(--sky-text)] hover:bg-white dark:bg-white/10 dark:hover:bg-white/20" aria-pressed={paused} onClick={() => setPaused(!paused)}>
              <svg viewBox="0 0 12 12" className="size-3 fill-current" aria-hidden="true">{paused ? <path d="M2 1l9 5-9 5z" /> : <path d="M2 1h3v10H2zM7 1h3v10H7z" />}</svg>
              {paused ? t.play : t.pause}
            </Button>
          </div>
        </div>

        {/* the greetings rise through the sky one at a time; they are decoration */}
        <div data-wind="words" className="relative mx-auto mt-5 h-36 w-full max-w-sm text-sm font-semibold md:mt-14 md:h-80 md:max-w-none xl:mt-0 md:text-lg" aria-hidden="true">
          <SkyWords paused={paused} />
        </div>
      </div>

      <div aria-hidden="true" className="pointer-events-none relative h-28 shrink-0 bg-linear-to-b from-[var(--sea-top)] to-[var(--sea-deep)] md:h-[clamp(10rem,26svh,15rem)]">
        <Wave className="sea-wave -top-[3.6rem] opacity-60 [animation-duration:13s] md:-top-[4.6rem] md:h-16!" fill="var(--sea-back, var(--sea-top))" />
        <div data-wind="boat" className="sea-day sea-rock absolute -top-16 right-[4%] w-14 md:-top-28 md:right-[6%] md:w-28">
          <Boat className="w-full [filter:url(#ink-outline)]" />
        </div>
        {/* between the waves, so the front one laps at the rock */}
        <Roost className="bottom-[calc(100%+1rem)] left-[2%] w-32 md:bottom-[calc(100%+1.25rem)] md:w-48 [filter:url(#ink-outline)]" />
        <Wave className="sea-wave -top-[47px] [animation-direction:reverse] [animation-duration:9s] md:-top-[55px] md:h-14!" fill="var(--sea-top)" />
        {/* the surface, where the wind draws ripples */}
        <div data-wind="surface" className="absolute inset-x-0 -top-7 h-8 overflow-hidden md:-top-9" />
        {/* Gió flies free over the water (see sea-gio.ts); where she rests with reduced motion is here */}
        <div data-fly className="sea-day absolute -top-24 left-[72%] w-fit md:-top-36">
          <div data-wind="gio" className="w-fit">
            <div className="sea-float">
              <Gull pose="fly" className="block size-12 md:size-24" />
            </div>
          </div>
        </div>

        <SeaFar />

        <Leapers className="-top-6 md:-top-8" size="w-6 md:w-11" />

        <HeroAnimals />

        <div className="absolute inset-0 overflow-hidden">
          {[6, 27, 49, 73, 92].map((left, i) => (
            <span key={left} className="sea-bubble absolute bottom-6 rounded-full border border-white/60" style={{ left: `${left}%`, width: 7 + (i % 3) * 4, height: 7 + (i % 3) * 4, animationDelay: `${-i * 1.7}s` }} />
          ))}
          <div className="sea-drift absolute inset-0 [animation-duration:32s]">
            <Fish className="bottom-12 left-[40%] w-8 -scale-x-100 md:bottom-24 md:w-12 [filter:url(#ink-outline)]" colour="#ffb627" />
            <Fish className="bottom-8 left-[47%] w-5 -scale-x-100 md:bottom-16 md:w-8 [filter:url(#ink-outline)]" colour="#ff8f73" />
          </div>
          <svg viewBox="0 0 1200 60" preserveAspectRatio="none" className="absolute bottom-0 h-9 w-full fill-[var(--sand)] md:h-16">
            <path d="M0 26q150-30 320-6t330 4t300-8t250 6V60H0z" />
          </svg>
          <Branch className="bottom-3 left-[4%] h-14 md:bottom-6 md:h-28" colour="#ff7a59" />
          <Branch className="bottom-2 left-[13%] h-9 md:bottom-4 md:h-16" colour="#ffb627" delay="-1.5s" />
          <Branch className="right-[5%] bottom-3 h-12 md:bottom-6 md:h-24" colour="#ff5d8f" delay="-3s" />
          <Weed className="bottom-4 left-[1%] h-16 md:bottom-8 md:h-36" delay="-1s" />
          <Fan className="bottom-4 left-[21%] hidden h-20 md:block" colour="#c86bd1" delay="-2s" />
          <Fan className="right-[16%] bottom-3 h-10 md:bottom-7 md:h-20" colour="#ff8f73" delay="-4s" />
          <Weed className="right-[1%] bottom-4 h-14 md:bottom-8 md:h-32" delay="-2.5s" />
          <Starfish className="bottom-1 left-[30%] w-6 md:bottom-3 md:w-9 [filter:url(#ink-outline)]" />
          <Shell className="right-[30%] bottom-1 w-5 md:bottom-3 md:w-8 [filter:url(#ink-outline)]" />
        </div>

        <SeaNear />
      </div>
    </section>
  );
}
