import { SeaAnimal } from '@/components/animals';
import { Fold } from '@/components/fold';
import { GioPlace } from '@/components/gio-place';
import { PearlDrop } from '@/components/pearl-drop';
import { StatIcon, type Stat } from '@/components/stat-icons';
import { Section } from '@/components/section';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import { animalFor } from '@/lib/sea';
import { formatVN } from '@/lib/time';
import { noNames, noteKinds } from './note-kinds';
import { Messages } from './room/chat';

/** The look of a finished class. It only draws; logbook.tsx decides who sees what. */
type Action = (form: FormData) => Promise<void>;
type Notes = { words: string; mistakes: string; practise: string };

export function NotesForm({ notes, action }: { notes?: Notes | null; action?: Action }) {
  return (
    <form action={action}>
      {noteKinds.map(([name, label, Icon, hint]) => (
        <label key={name} className="max-w-none!">
          <span className="flex items-center gap-2"><Icon aria-hidden="true" className="text-primary size-4" /> {label}</span>
          <textarea name={name} className="max-w-none!" maxLength={2000} placeholder={hint} defaultValue={notes?.[name]} />
        </label>
      ))}
      <p className="text-muted-foreground m-0 text-sm">{noNames}</p>
      <SubmitButton>Save notes</SubmitButton>
    </form>
  );
}

/** The tutor's notes as a student reads them. */
export function NotesRead({ notes }: { notes: Notes }) {
  const written = noteKinds.filter(([name]) => notes[name]);
  if (!written.length) return <p className="text-muted-foreground">The tutor wrote no notes.</p>;
  return (
    <dl>
      {written.map(([name, label, Icon]) => (
        <div key={name}>
          <dt className="flex items-center gap-2"><Icon aria-hidden="true" className="text-primary size-4" /> {label}</dt>
          <dd className="whitespace-pre-line">{notes[name]}</dd>
        </div>
      ))}
    </dl>
  );
}

export function MyNote({ note, action }: { note: string; action?: Action }) {
  return (
    <form action={action}>
      <label className="max-w-none!">
        <span className="sr-only">My private notes</span>
        <textarea name="note" className="max-w-none!" maxLength={4000} defaultValue={note} placeholder="Only you can read this." />
      </label>
      <SubmitButton>Save my notes</SubmitButton>
    </form>
  );
}

export function RateForm({ action }: { action?: Action }) {
  return (
    <form action={action}>
      <fieldset className="border-0 p-0">
        <legend className="sr-only">Stars</legend>
        {/* drawn from 5 down and laid out backwards, so CSS can light the chosen star and all those before it */}
        <div className="stars">
          {[5, 4, 3, 2, 1].map((n) => (
            <label key={n}>
              <input type="radio" name="stars" value={n} required aria-label={`${n} stars`} className="sr-only" />
              <span aria-hidden="true">★</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="max-w-none!">
        Comment (only the tutor and admins see it, without your name)
        <textarea name="comment" className="max-w-none!" maxLength={500} />
      </label>
      <SubmitButton look="cta">Send rating</SubmitButton>
    </form>
  );
}

export type Person = { id: string; name: string; detail?: string; action?: React.ReactNode };

export function LogbookView(props: {
  topic: string;
  about?: string;
  language: string;
  level: string;
  startsAt: string;
  tutor: React.ReactNode;
  stats: [icon: Stat, text: string][];
  confirm?: React.ReactNode;
  notes?: React.ReactNode;
  /** one line about the notes, shown while the card is shut */
  notesHint?: string;
  /** open from the start: for a tutor with nothing written yet */
  notesOpen?: boolean;
  /** how far Gió's island has grown, and the line that says so */
  gioTier?: number;
  island?: string;
  chat?: React.ComponentProps<typeof Messages>['messages'];
  people?: Person[];
  /** cards from the tutor's notes, for a student who came */
  practice?: React.ReactNode;
  rate?: React.ReactNode;
  /** already sent, so there is nothing left to fill in */
  rated?: boolean;
  ratings?: { stars: number; comment: string | null }[] | null;
  myNote?: React.ReactNode;
  pearls?: React.ComponentProps<typeof PearlDrop>;
}) {
  return (
    <>
      <Section className="logbook border-t-primary from-card to-accent overflow-x-clip border-t-4 bg-linear-to-br">
        {/* the title on one side, Gió's own bit of sky on the other; on a phone the sky goes underneath */}
        <div className="flex flex-wrap items-stretch gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-[1_1_18rem] items-start gap-3">
            <SeaAnimal kind={animalFor(props.language)} className="size-14 shrink-0 sm:size-16" />
            <div className="min-w-0 flex-1">
              <p className="text-primary m-0 text-sm font-bold">Class finished · {formatVN(props.startsAt)}</p>
              <h1 className="m-0 wrap-break-word">{props.topic}</h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                <Badge variant="secondary">{props.language}</Badge>
                <Badge variant="outline">{props.level}</Badge>
                <span>with {props.tutor}</span>
              </div>
            </div>
          </div>
          <div className="relative h-20 min-w-32 flex-[1_1_14rem]">
            <GioPlace tier={props.gioTier} />
          </div>
        </div>
        {props.about && <p className="whitespace-pre-line wrap-break-word">{props.about}</p>}
        {props.island && <p className="text-muted-foreground mt-0 mb-0 text-sm">{props.island}</p>}
        {props.stats.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {props.stats.map(([icon, text]) => (
              <span key={icon} className="bg-card flex items-center gap-2 rounded-full border py-1 pr-4 pl-2 font-bold shadow-sm">
                <StatIcon kind={icon} /> {text}
              </span>
            ))}
          </div>
        )}
      </Section>

      {props.confirm}

      {props.pearls && <PearlDrop {...props.pearls} />}

      <div className="grid items-start gap-4 md:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 [&>section]:first:mt-0">
          {/* the reminder on the Classes page leads here; the margin keeps it clear of the fixed header */}
          {props.practice && <div id="practise" className="mb-4 scroll-mt-20 [&>section]:mt-0">{props.practice}</div>}
          {props.notes && <Fold title="Class notes" hint={props.notesHint} open={props.notesOpen}>{props.notes}</Fold>}
          {props.chat && props.chat.length > 0 && (
            <Fold title={`Chat (${props.chat.length})`} hint={`${props.chat.at(-1)!.name}: ${props.chat.at(-1)!.text}`}>
              <div className="max-h-96 overflow-y-auto">
                <Messages messages={props.chat} />
              </div>
            </Fold>
          )}
        </div>
        <div className="min-w-0 [&>section]:first:mt-0">
          {props.rate && <Section title="Rate this class" className="border-cta">{props.rate}</Section>}
          {props.rated && (
            <Section title="Thanks for rating!">
              <p className="m-0">Your rating helps your tutor. They do not see who sent it.</p>
            </Section>
          )}
          {props.people && (
            <Section title="Who came">
              {props.people.length === 0 && <p className="text-muted-foreground">Nobody.</p>}
              <div className="grid gap-2">
                {props.people.map((p) => (
                  <div key={p.id} className="flex items-center gap-2">
                    <span aria-hidden="true" className="bg-highlight text-foreground grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold">
                      {p.name.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold wrap-break-word">{p.name}</span>
                      {p.detail && <span className="text-muted-foreground block text-sm">{p.detail}</span>}
                    </span>
                    {p.action}
                  </div>
                ))}
              </div>
            </Section>
          )}
          {props.ratings && (
            <Section title="Ratings">
              {props.ratings.length === 0 && <p className="text-muted-foreground">No ratings yet.</p>}
              {props.ratings.map((r, i) => (
                <p key={i}>
                  <span className="text-[#e09a00]" aria-label={`${r.stars} stars`}>{'★'.repeat(r.stars)}</span> {r.comment}
                </p>
              ))}
            </Section>
          )}
          {props.myNote && <Section title="My private notes">{props.myNote}</Section>}
        </div>
      </div>
    </>
  );
}
