'use client';
import { useT } from '@/components/lang';
import { Fish } from 'lucide-react';
import { useActionState, useState } from 'react';
import { SeaAnimal } from '@/components/animals';
import { ClassFacts } from '@/components/class-facts';
import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { Badge } from '@/components/ui/badge';
import type { Meeting } from '@/lib/meetings';
import { animalFor, seatsLeft } from '@/lib/sea';
import { formatVN, parseVN, toInputVN } from '@/lib/time';
import { languageName, LANGUAGES, LEVELS } from '@/lib/tutor-options';

const chip =
  'bg-card hover:border-primary has-checked:border-primary has-checked:bg-accent has-focus-visible:ring-ring/50 relative flex cursor-pointer items-center gap-2 rounded-full border-2 px-3 py-1.5 font-semibold transition has-checked:shadow-md has-focus-visible:ring-3';
// the radio covers its chip unseen, so clicks, keys and the browser's "please pick one" all land on it
const unseen = 'absolute inset-0 m-0 size-full! cursor-pointer opacity-0';

/** One choice from a row of chips, or "Other" and your own words. The form gets it under `name`. */
export function Choice({ name, legend, own, known, value, onChange, picture, show = (o) => o }: { name: string; legend: string; /** the name of the box for your own words */ own: string; show?: (option: string) => string; known: string[]; value: string; onChange: (v: string) => void; picture?: (option: string) => React.ReactNode }) {
  const t = useT();
  const [other, setOther] = useState(value !== '' && !known.includes(value));
  return (
    <fieldset className="border-0 p-0">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {[...known, 'Other'].map((option) => (
          <label key={option} className={chip}>
            <input
              type="radio"
              name={`${name}Pick`}
              required
              className={unseen}
              checked={option === 'Other' ? other : !other && value === option}
              onChange={() => {
                setOther(option === 'Other');
                onChange(option === 'Other' ? '' : option);
              }}
            />
            {picture?.(option)}
            {option === 'Other' ? t('Other', 'Khác') : show(option)}
          </label>
        ))}
      </div>
      {other ? (
        <input name={name} aria-label={own} placeholder={own} value={value} onChange={(e) => onChange(e.target.value)} maxLength={120} required autoFocus />
      ) : (
        <input type="hidden" name={name} value={value} />
      )}
    </fieldset>
  );
}

type Send = (before: { error: string }, form: FormData) => Promise<{ error: string }>;
/** From a class request: what the students said yes to, and how many of them need a seat. The tutor sees it but cannot change it. */
type Agreed = { language: string; level: string; topic: string; starts_at: string; people: number };
type Props = { meeting?: Meeting; tutor: string; action: Send; submit: string; cta?: boolean; agreed?: Agreed };

/** The host and edit form: filling it in builds the page students will see. */
export function ClassBuilder({ meeting, tutor, action, submit, cta, agreed }: Props) {
  const t = useT();
  const [result, send] = useActionState(action, { error: '' });
  const first = agreed ?? meeting;
  const [language, setLanguage] = useState(first?.language ?? '');
  const [level, setLevel] = useState(first?.level ?? '');
  const [topic, setTopic] = useState(first?.topic ?? '');
  const [about, setAbout] = useState(meeting?.about ?? '');
  const [questions, setQuestions] = useState(meeting?.questions.join('\n') ?? '');
  const [startsAt, setStartsAt] = useState(first ? toInputVN(new Date(first.starts_at)) : '');
  const [lengthMin, setLengthMin] = useState(meeting?.length_min ?? 45);
  const [seats, setSeats] = useState(meeting?.seats ?? Math.max(5, agreed?.people ?? 0));
  // a class needs three seats, and everyone who asked for it needs one
  const fewest = Math.max(3, agreed?.people ?? 0);
  const start = parseVN(startsAt);

  return (
    // React empties a form once its action has run; what was typed stays, so that one mistake can be put right
    <form action={send} onReset={(e) => e.preventDefault()}>
    <div className="grid w-full items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {/* first on a phone, beside the form on a wide screen. It is laid out as the class page is. */}
      <aside className="lg:sticky lg:top-20 lg:order-last lg:max-h-[calc(100svh-6rem)] lg:overflow-y-auto">
        <p className="text-muted-foreground mt-0 text-sm font-semibold">{t('What students will see on the class page', 'Sinh viên sẽ thấy thế này ở trang lớp học')}</p>
        <div className="bg-card border-primary min-w-0 rounded-2xl border border-t-4 p-5 shadow-lg">
          {/* a new key when the animal changes, so it makes its little entrance again */}
          <SeaAnimal key={animalFor(language)} kind={animalFor(language)} className="motion-safe:animate-in zoom-in-50 spin-in-12 float-right ml-2 size-16 duration-500" />
          <div className="flex min-h-6 flex-wrap gap-2">
            <Badge variant="secondary">{languageName(language, t) || t('Language', 'Ngôn ngữ')}</Badge>
            <Badge variant="outline">{level || t('Level', 'Trình độ')}</Badge>
            <Badge>{t('scheduled', 'sắp diễn ra')}</Badge>
          </div>
          <h2 className={`mt-3 mb-2 text-2xl font-extrabold wrap-break-word ${topic ? '' : 'text-muted-foreground'}`}>{topic || t('Your topic', 'Chủ đề của bạn')}</h2>
          <p className={`whitespace-pre-line wrap-break-word ${about ? '' : 'text-muted-foreground text-sm'}`}>{about || t('What you write under “About this class” appears here.', 'Nội dung bạn viết ở mục “Giới thiệu lớp học” sẽ hiện ở đây.')}</p>
          <ClassFacts startsAt={Number.isNaN(start.getTime()) ? undefined : start.toISOString()} minutes={lengthMin} tutor={tutor} seats={seatsLeft(seats, agreed?.people ?? 0, t)} />
          {/* a picture of the button, not a button */}
          <span className="bg-cta text-cta-foreground mt-4 inline-block rounded-full px-6 py-2 text-sm font-bold">{t('Book a seat', 'Đặt chỗ')}</span>
        </div>
      </aside>

      <div className="bg-card grid min-w-0 gap-5 rounded-2xl border p-5 shadow-sm [&_input:not([type=radio],[type=range],[type=hidden])]:w-full [&_label]:font-semibold">
        {agreed ? (
          <div className="bg-secondary text-secondary-foreground rounded-xl px-4 py-3">
            <p className="m-0 font-bold wrap-break-word">{agreed.topic}</p>
            <p className="m-0 text-sm">{languageName(agreed.language, t)}, {agreed.level}. {formatVN(agreed.starts_at, t.lang)}.</p>
            <p className="m-0 mt-2 text-sm">{t('Students agreed to this, so it stays as it is. You choose the description, questions, length and seats.', 'Sinh viên đã đồng ý với các thông tin này nên chúng được giữ nguyên. Bạn chọn phần giới thiệu, câu hỏi, thời lượng và số chỗ.')}</p>
          </div>
        ) : (
        <>
        <Choice name="language" legend={t('Language', 'Ngôn ngữ')} own={t('Your own language', 'Ngôn ngữ khác')} show={(o) => languageName(o, t)} known={LANGUAGES} value={language} onChange={setLanguage} picture={(o) => <SeaAnimal kind={animalFor(o)} className="size-7" />} />
        <Choice name="level" legend={t('Level', 'Trình độ')} own={t('Your own level', 'Trình độ khác')} known={LEVELS} value={level} onChange={setLevel} />
        <label>
          {t('Topic', 'Chủ đề')}
          <input name="topic" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={120} required placeholder={t('Ordering food abroad', 'Gọi món khi ở nước ngoài')} />
        </label>
        </>
        )}
        <label className="max-w-none!">
          {t('About this class (optional)', 'Giới thiệu lớp học (không bắt buộc)')}
          <textarea className="max-w-none!" name="about" value={about} onChange={(e) => setAbout(e.target.value)} maxLength={1000} rows={4} placeholder={t('What will you practise? Should students bring anything?', 'Lớp sẽ luyện gì? Sinh viên có cần chuẩn bị gì không?')} />
        </label>
        <label className="max-w-none!">
          {t('Questions to prepare (optional)', 'Câu hỏi chuẩn bị trước (không bắt buộc)')}
          <textarea className="max-w-none!" name="questions" aria-describedby="questions-help" value={questions} onChange={(e) => setQuestions(e.target.value)} maxLength={1100} rows={4} placeholder={t('What do you order when you eat out?\nWhat was your best meal?', 'Mỗi dòng một câu, ví dụ:\nWhat do you order when you eat out?')} />
          <span id="questions-help" className="text-muted-foreground block text-sm font-normal">{t('Up to 5, one on each line. Booked students see them before the class, and you can show each one in the room.', 'Tối đa 5 câu, mỗi dòng một câu. Sinh viên đã đặt chỗ thấy trước buổi học, và bạn có thể chiếu từng câu trong phòng.')}{language === 'English' && t(' If you leave this empty, they get 3 ready questions.', ' Nếu để trống, các bạn sẽ nhận 3 câu hỏi có sẵn.')}</span>
        </label>
        {!agreed && <label>
          {t('Start (Vietnam time)', 'Bắt đầu (giờ Việt Nam)')}
          <input type="datetime-local" name="startsAt" max="2099-12-31T23:59" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
        </label>}
        <label>
          {t(`Length: ${lengthMin} minutes`, `Thời lượng: ${lengthMin} phút`)}
          <input type="range" name="lengthMin" min={30} max={60} value={lengthMin} onChange={(e) => setLengthMin(Number(e.target.value))} className="accent-primary h-6 w-full cursor-pointer" />
        </label>
        <fieldset className="border-0 p-0">
          <legend className="mb-1.5 text-sm font-medium">{t(`Student seats: ${seats}`, `Số chỗ cho sinh viên: ${seats}`)}</legend>
          <div className="flex flex-wrap gap-1">
            {[1, 2, 3, 4, 5, 6, 7].map((n) => {
              const fish = <Fish aria-hidden="true" className={`size-8 transition ${n <= seats ? 'text-primary fill-highlight scale-110' : 'text-muted-foreground opacity-40'}`} />;
              // seats that cannot be taken away: these fish are always swimming
              if (n < fewest) return <span key={n} className="p-1">{fish}</span>;
              return (
                <label key={n} className="has-focus-visible:ring-ring/50 relative cursor-pointer rounded-lg p-1 has-focus-visible:ring-3">
                  <input type="radio" name="seats" value={n} checked={seats === n} onChange={() => setSeats(n)} aria-label={t(`${n} seats`, `${n} chỗ`)} className={unseen} />
                  {fish}
                </label>
              );
            })}
          </div>
        </fieldset>
        {/* beside the button, where the eyes are when it is pressed */}
        <ErrorBanner error={result.error} />
        <SubmitButton look={cta ? 'cta' : 'main'} className="justify-self-start">{submit}</SubmitButton>
      </div>
    </div>
    </form>
  );
}
