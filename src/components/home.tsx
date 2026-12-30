'use client';
import { MotionConfig, motion } from 'motion/react';
import { signInWithGoogle } from '@/app/login/actions';
import { contact } from './contact';
import { Faq } from './faq';
import { Hero } from './hero';
import { useLang } from './lang';
import { DawnIcon, LighthouseIcon, SilentIcon } from './icons';
import { OceanScene } from './ocean-scene';
import { languageName } from '@/lib/tutor-options';
import { textIn } from '@/lib/lang';
import { useStill } from './still';
import { SubmitButton } from './submit';
import { Voyage } from './voyage';
import { formatVN } from '@/lib/time';

const text = {
  en: {
    title: ['Dive in.', 'Start speaking.'],
    lead: 'Small live speaking classes with tutors, made for students of Nha Trang University.',
    signIn: 'Sign in with NTU Google',
    go: 'Go to classes',
    comingTitle: 'Coming up',
    comingLead: 'Sign in to take a seat.',

    seeClasses: 'See upcoming classes',
    pause: 'Pause motion',
    play: 'Play motion',
    seatsLeft: (left: number, seats: number) => `${left} of ${seats} seats left`,
    minutes: (n: number) => `${n} minutes`,
    how: 'How it works',
    steps: [
      ['Book a seat', 'Pick a class by language, level and time. Each has only 3 to 7 students, so everyone gets to talk.'],
      ['Join the live room', 'Speak face to face with your tutor for 30 to 60 minutes. Video and audio are never recorded.'],
      ['Grow and earn', 'Read the tutor’s notes after class, collect points and trade them for rewards.'],
    ],
    why: 'Why we exist',
    problemTitle: 'The problem',
    problem: 'You can study a language for years and still rarely get the chance to speak it with someone who listens and helps.',
    purposeTitle: 'Our purpose',
    purpose: 'Every NTU student deserves a friendly place to practise speaking out loud.',
    visionTitle: 'Our vision',
    vision: 'A campus where no student is afraid to speak.',
    about: 'TalkBuddyNTU is a student-built project from Nha Trang University. Tutors are approved one by one, and only NTU students and alumni can sign in.',
    faqTitle: 'Questions and answers',
    faqLead: 'Tap a question and TalkBuddy replies.',
    faqMore: 'Still curious? Ask us',
    faq: [
      ['Who can join, and what does it cost?', 'NTU students and alumni, with an NTU Google account or a personal one linked to it. It costs nothing.'],
      ['Are classes recorded?', 'Video and audio are never recorded. The class chat and the tutor’s notes are saved, so the people in the class can read them afterwards.'],
      ['How do I become a tutor?', 'Sign in, choose “Become a tutor” and fill in a short application. Tutors are students or lecturers in a foreign-language major, and an admin reviews each one.'],
      ['How do I earn points, and what are they for?', 'A class counts when it runs at least 30 minutes and at least 3 students stay for three quarters of it. There is a daily limit. Spend points in the shop, for example on an avatar, a badge or a frame.'],
      ['What if no class suits me?', 'Ask for one: choose a language, a topic and a time, and let others join. When a tutor takes your request, everyone in it is booked. You can give up that seat for free until 6 hours before the start. After that, or if you do not come, you get a flag.'],
      ['What if I cannot make it?', 'Give up your seat on the class page, so someone else can take it. If fewer than 70% of the booked students have arrived 15 minutes after the start, the tutor may cancel the class and flag those who are missing. Three flags in a month close your shop for 30 days.'],
      ['What if someone behaves badly?', 'Report it from the class page with a file or a chat message as evidence. Admins review it and can give a warning and take points back. A warned person can appeal within 7 days to a different admin, and repeated warnings block the account.'],
    ],
    talk: 'Contact us',
    write: 'Questions, ideas or want to tutor? Write to us.',
  },
  vi: {
    title: ['Mạnh dạn lên.', 'Bắt đầu nói.'],
    lead: 'Lớp luyện nói trực tuyến nhóm nhỏ cùng trợ giảng, dành cho sinh viên Trường Đại học Nha Trang.',
    signIn: 'Đăng nhập bằng Google NTU',
    go: 'Vào danh sách lớp',
    comingTitle: 'Sắp diễn ra',
    comingLead: 'Đăng nhập để giữ chỗ.',

    seeClasses: 'Xem các lớp sắp diễn ra',
    pause: 'Dừng chuyển động',
    play: 'Bật chuyển động',
    seatsLeft: (left: number, seats: number) => `Còn ${left}/${seats} chỗ`,
    minutes: (n: number) => `${n} phút`,
    how: 'Cách hoạt động',
    steps: [
      ['Đặt chỗ', 'Chọn lớp theo ngôn ngữ, trình độ và giờ học. Mỗi lớp chỉ 3 đến 7 sinh viên, ai cũng được nói.'],
      ['Vào phòng học', 'Trò chuyện trực tiếp với trợ giảng trong 30 đến 60 phút. Hình ảnh và âm thanh không bị ghi lại.'],
      ['Tiến bộ và tích điểm', 'Xem ghi chú của trợ giảng sau buổi học, tích điểm và đổi phần thưởng.'],
    ],
    why: 'Vì sao có TalkBuddyNTU',
    problemTitle: 'Vấn đề',
    problem: 'Bạn có thể học ngoại ngữ nhiều năm mà vẫn hiếm khi được nói với một người chịu lắng nghe và giúp mình.',
    purposeTitle: 'Mục đích',
    purpose: 'Mọi sinh viên NTU đều xứng đáng có một nơi thân thiện để luyện nói.',
    visionTitle: 'Tầm nhìn',
    vision: 'Một giảng đường nơi không sinh viên nào ngại mở lời.',
    about: 'TalkBuddyNTU là dự án do sinh viên Trường Đại học Nha Trang xây dựng. Trợ giảng được duyệt từng người, và chỉ sinh viên và cựu sinh viên NTU mới đăng nhập được.',
    faqTitle: 'Hỏi và đáp',
    faqLead: 'Chạm vào câu hỏi, TalkBuddy sẽ trả lời.',
    faqMore: 'Còn thắc mắc? Hỏi chúng mình',
    faq: [
      ['Ai được tham gia và có mất phí không?', 'Sinh viên và cựu sinh viên NTU, đăng nhập bằng tài khoản Google của NTU hoặc tài khoản cá nhân đã liên kết. Hoàn toàn miễn phí.'],
      ['Lớp học có bị ghi lại không?', 'Hình ảnh và âm thanh không bao giờ bị ghi lại. Tin nhắn trong lớp và ghi chú của trợ giảng được lưu để người trong lớp xem lại.'],
      ['Làm sao để trở thành trợ giảng?', 'Đăng nhập, chọn “Làm trợ giảng” và điền đơn ngắn. Trợ giảng là sinh viên hoặc giảng viên ngành ngoại ngữ, và được quản trị viên xét duyệt từng đơn.'],
      ['Tích điểm thế nào và điểm dùng để làm gì?', 'Buổi học được tính khi kéo dài ít nhất 30 phút và có ít nhất 3 sinh viên ở lại ba phần tư thời gian. Mỗi ngày có giới hạn. Điểm dùng để đổi trong cửa hàng, ví dụ ảnh đại diện, huy hiệu hoặc khung tên.'],
      ['Nếu không có lớp nào phù hợp thì sao?', 'Hãy yêu cầu một lớp: chọn ngôn ngữ, chủ đề và giờ học, rồi để bạn khác cùng tham gia. Khi có trợ giảng nhận, mọi người trong yêu cầu đều được đặt chỗ. Bạn được trả chỗ miễn phí chậm nhất 6 tiếng trước khi lớp bắt đầu. Sau đó, hoặc nếu vắng mặt, bạn sẽ bị gắn một cờ.'],
      ['Nếu tôi không tham gia được thì sao?', 'Hãy trả chỗ trên trang lớp học để người khác đăng ký. Nếu sau 15 phút chưa đến 70% sinh viên đã đặt chỗ có mặt, trợ giảng có thể hủy lớp và gắn cờ cho người vắng. Ba cờ trong một tháng sẽ đóng cửa hàng của bạn 30 ngày.'],
      ['Nếu có người cư xử không đúng mực?', 'Báo cáo từ trang lớp học, kèm tệp hoặc tin nhắn làm bằng chứng. Quản trị viên xem xét, có thể cảnh cáo và thu hồi điểm. Người bị cảnh cáo có 7 ngày khiếu nại tới một quản trị viên khác; bị cảnh cáo nhiều lần sẽ bị khóa tài khoản.'],
    ],
    talk: 'Liên hệ',
    write: 'Bạn có câu hỏi, góp ý hoặc muốn làm trợ giảng? Hãy viết cho chúng mình.',
  },
};

// text is always visible; scrolling it into view only lifts it a little
const rise = { initial: { y: 20 }, whileInView: { y: 0 }, viewport: { once: true }, transition: { duration: 0.5 } };

/** What a visitor who is not signed in may see of an upcoming class. */
export type Coming = { language: string; level: string; startsAt: string; minutes: number; left: number; seats: number };

export function Home({ signedIn = false, classes = [] }: { signedIn?: boolean; classes?: Coming[] }) {
  const lang = useLang();
  const t = text[lang];
  const still = useStill();
  // always Vietnam time, in the visitor's language, so the server and the browser print the same text
  const when = (iso: string) => formatVN(iso, lang);

  return (
    // a new key when the choice changes: Motion reads it only when it first draws each part
    <MotionConfig key={String(still)} reducedMotion={still ? 'always' : 'user'}>
      <div lang={lang}>
        <Hero t={t} signedIn={signedIn} coming={classes.length > 0} />

        {classes.length > 0 && (
          <section id="coming" className="scroll-mt-20 py-6">
            <h2 className="text-center text-2xl text-balance">{t.comingTitle}</h2>
            <ul className="my-5 grid list-none gap-4 p-0 sm:grid-cols-3">
              {classes.map((c, i) => (
                <li key={i} className="bg-card min-w-0 rounded-2xl border p-5 shadow-sm break-words">
                  <p className="m-0 text-lg font-bold">{languageName(c.language, textIn(lang))}</p>
                  <p className="text-muted-foreground m-0 text-sm">{c.level}</p>
                  <p className="mt-3 mb-0 font-semibold" suppressHydrationWarning>{when(c.startsAt)}</p>
                  <p className="text-muted-foreground m-0 text-sm">{t.minutes(c.minutes)}</p>
                  <p className="text-primary mt-2 mb-0 text-sm font-semibold">{t.seatsLeft(c.left, c.seats)}</p>
                </li>
              ))}
            </ul>
            <form action={signInWithGoogle} className="m-0 flex flex-col items-center text-center">
              <p className="text-muted-foreground mb-3">{t.comingLead}</p>
              <SubmitButton look="cta" className="h-12 rounded-full px-6 text-base shadow-lg">{t.signIn}</SubmitButton>
            </form>
          </section>
        )}

        <section id="how" className="scroll-mt-20 py-6">
          <h2 className="text-center text-2xl text-balance">{t.how}</h2>
          <Voyage steps={t.steps} />
        </section>

        <motion.section id="why" className="scroll-mt-20 py-10" {...rise}>
          <OceanScene title={t.why}>
            <div className="grid gap-4 md:grid-cols-3">
              {[
                [SilentIcon, t.problemTitle, t.problem] as const,
                [LighthouseIcon, t.purposeTitle, t.purpose] as const,
                [DawnIcon, t.visionTitle, t.vision] as const,
              ].map(([Art, title, body], i) => (
                <motion.div key={title} {...rise} transition={{ duration: 0.6, delay: 0.2 + i * 0.25 }} whileHover={{ scale: 1.04 }}>
                  <div className="sea-float bg-card/95 h-full rounded-2xl p-5 text-center shadow-xl" style={{ animationDelay: `${-i * 1.4}s` }}>
                    <Art className="mx-auto size-16" />
                    <h3 className="mt-2">{title}</h3>
                    <p>{body}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </OceanScene>
          <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-center">{t.about}</p>
        </motion.section>

        <motion.section id="faq" className="scroll-mt-20 py-10" {...rise}>
          <Faq title={t.faqTitle} lead={t.faqLead} more={t.faqMore} items={t.faq} />
        </motion.section>

        <motion.section id="contact" className="bg-primary text-primary-foreground my-6 scroll-mt-20 rounded-3xl px-6 py-10 text-center" {...rise}>
          <h2 className="mt-0 text-2xl text-balance">{t.talk}</h2>
          <p>{t.write}</p>
          <p>
            <a className="text-inherit font-bold underline underline-offset-4" href={`mailto:${contact}`}>
              {contact}
            </a>
          </p>
        </motion.section>
      </div>
    </MotionConfig>
  );
}
