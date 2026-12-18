/** The top of the home page: one wide sea, from the sky with the greetings down to the sand. */
import Link from 'next/link';
import { signInWithGoogle } from '@/app/login/actions';
import { Gull } from './gull';
import { Leapers, Meteors, Roost } from './night';
import { Branch, Cloud, Fan, Fish, Wave, Weed } from './ocean-scene';
import { Shell, Starfish } from './sea-strip';
import { SkyWords } from './sky-words';
import { SubmitButton } from './submit';
import { Button } from './ui/button';
import { Boat } from './voyage';

// where each greeting floats, in percent so one list serves a phone and a wide screen
const bubbles = [
  ['Hello!', 'left-0 top-[4%]', 'bg-primary text-primary-foreground'],
  ['Xin chào!', 'right-0 top-0', 'bg-cta text-cta-foreground'],
  ['こんにちは', 'left-[5%] top-[44%]', 'bg-card text-card-foreground dark:bg-foreground dark:text-background'],
  ['你好', 'right-[9%] top-[40%]', 'bg-highlight text-foreground'],
  ['Bonjour', 'left-[38%] top-[72%]', 'bg-secondary text-secondary-foreground dark:border-primary dark:bg-accent'],
];

type Words = { title: string[]; lead: string; signIn: string; go: string };

export function Hero({ t, lang, onLang, signedIn }: { t: Words; lang: 'en' | 'vi'; onLang: (l: 'en' | 'vi') => void; signedIn: boolean }) {
  return (
    <section className="sea-scene sea-hero relative isolate -mt-6 flex overflow-hidden min-h-[min(calc(100svh-3.6rem),54rem)] flex-col bg-linear-to-b from-[var(--sky-top)] to-[var(--sky-low)] text-[var(--sky-text)]">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="sea-stars absolute inset-x-0 top-0 h-2/3" />
        <Meteors className="top-0 h-2/3" />
        <span className="sea-sun sea-glow absolute top-4 right-5 size-11 rounded-full bg-[var(--sun)] md:top-3 md:right-[3%] md:size-14 xl:top-6 xl:size-20" />
        <div className="sea-drift absolute inset-0 [animation-duration:60s]">
          <Cloud className="top-3 left-[46%] w-24 md:top-8 md:left-[12%] md:w-44" />
          <Cloud className="top-[46%] left-[64%] w-20 opacity-70 md:top-[12%] md:w-32" />
        </div>
        <div className="sea-drift absolute inset-0 [animation-delay:-45s] [animation-duration:90s]">
          <Cloud className="top-[58%] left-[20%] w-16 opacity-60 md:top-[54%] md:w-28" />
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-5xl flex-1 content-center items-center px-4 pt-3 pb-24 md:grid-cols-[1.15fr_1fr] md:gap-8 md:pt-6 md:pb-20">
        <div className="motion-safe:animate-in fade-in slide-in-from-left-6 duration-700">
          <div className="flex w-fit gap-1 rounded-full bg-white/20 p-1" role="group" aria-label="Language">
            {(['en', 'vi'] as const).map((l) => (
              <Button key={l} size="sm" variant={l === lang ? 'default' : 'ghost'} className={`rounded-full ${l === lang ? '' : 'hover:bg-white/25 hover:text-[var(--sky-text)] dark:hover:bg-white/10'}`} aria-pressed={l === lang} onClick={() => onLang(l)}>
                {l.toUpperCase()}
              </Button>
            ))}
          </div>
          <h1 className="mt-3 mb-3 text-4xl leading-tight min-[360px]:text-[2.6rem] sm:text-5xl lg:mt-6 lg:text-6xl">
            {t.title[0]}
            <br />
            {t.title[1]}
          </h1>
          <p className="max-w-md text-base font-medium sm:text-lg">{t.lead}</p>
          {signedIn ? (
            <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 mt-3 h-12 rounded-full px-6 text-base font-bold shadow-lg">
              <Link href="/meetings">{t.go}</Link>
            </Button>
          ) : (
            <form action={signInWithGoogle} className="mt-3 mb-0">
              <SubmitButton look="cta" className="h-12 rounded-full px-6 text-base shadow-lg">{t.signIn}</SubmitButton>
            </form>
          )}
        </div>

        {/* a tap pops a greeting (.sea-hail); they are decoration, so they stay out of the tab order */}
        <div className="relative mx-auto mt-5 h-36 w-full max-w-sm text-lg font-bold md:mt-14 md:h-80 md:max-w-none xl:mt-0 md:text-2xl" aria-hidden="true">
          <SkyWords />
          {bubbles.map(([word, place, colour], i) => (
            <span key={word} className={`motion-safe:animate-in fade-in zoom-in-0 fill-mode-both absolute duration-500 ${place}`} style={{ animationDelay: `${300 + i * 200}ms` }}>
              <span className="sea-float block" style={{ animationDelay: `${-i * 1.3}s`, animationDuration: `${4 + i * 0.4}s` }}>
                <span tabIndex={-1} className={`sea-hail block cursor-pointer rounded-3xl rounded-bl-sm border px-4 py-2 whitespace-nowrap shadow-lg select-none md:px-5 md:py-3 ${colour}`}>
                  {word}
                </span>
              </span>
            </span>
          ))}
        </div>
      </div>

      <div aria-hidden="true" className="pointer-events-none relative h-28 shrink-0 bg-linear-to-b from-[var(--sea-top)] to-[var(--sea-deep)] md:h-[clamp(10rem,26svh,15rem)]">
        <Wave className="sea-wave -top-[3.6rem] opacity-60 [animation-duration:13s] md:-top-[4.6rem] md:h-16!" fill="var(--sea-back, var(--sea-top))" />
        <div className="sea-day sea-rock absolute -top-16 right-[4%] w-14 md:-top-28 md:right-[6%] md:w-28">
          <Boat className="w-full" />
        </div>
        {/* between the waves, so the front one laps at the rock */}
        <Roost className="bottom-[calc(100%+1rem)] left-[2%] w-32 md:bottom-[calc(100%+1.25rem)] md:w-48" />
        <Wave className="sea-wave -top-[47px] [animation-direction:reverse] [animation-duration:9s] md:-top-[55px] md:h-14!" fill="var(--sea-top)" />
        {/* Gió glides to and fro just above the water: below the greetings, and turning back before the boat */}
        <div className="sea-day sea-glide absolute -top-20 right-20 left-0 md:-top-[7.75rem] md:right-48">
          <div className="sea-float">
            <div className="sea-turn w-fit">
              <Gull pose="fly" className="block size-12 md:size-24" />
            </div>
          </div>
        </div>

        <Leapers className="-top-6 md:-top-8" size="w-6 md:w-11" />

        <div className="absolute inset-0 overflow-hidden">
          {[6, 27, 49, 73, 92].map((left, i) => (
            <span key={left} className="sea-bubble absolute bottom-6 rounded-full border border-white/60" style={{ left: `${left}%`, width: 7 + (i % 3) * 4, height: 7 + (i % 3) * 4, animationDelay: `${-i * 1.7}s` }} />
          ))}
          <div className="sea-drift absolute inset-0 [animation-duration:32s]">
            <Fish className="bottom-12 left-[40%] w-8 -scale-x-100 md:bottom-24 md:w-12" colour="#ffb627" />
            <Fish className="bottom-8 left-[47%] w-5 -scale-x-100 md:bottom-16 md:w-8" colour="#ff8f73" />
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
          <Starfish className="bottom-1 left-[30%] w-6 md:bottom-3 md:w-9" />
          <Shell className="right-[30%] bottom-1 w-5 md:bottom-3 md:w-8" />
        </div>
      </div>
    </section>
  );
}
