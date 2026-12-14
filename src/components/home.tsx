'use client';
import { MotionConfig, motion } from 'motion/react';
import Link from 'next/link';
import { useState } from 'react';
import { signInWithGoogle } from '@/app/login/actions';
import { contact } from './contact';
import { Faq } from './faq';
import { DawnIcon, LighthouseIcon, SilentIcon } from './icons';
import { OceanScene } from './ocean-scene';
import { SubmitButton } from './submit';
import { Button } from './ui/button';
import { Voyage } from './voyage';

const text = {
  en: {
    title: ['Dive in.', 'Start speaking.'],
    lead: 'Small live speaking classes with tutors, made for students of Nha Trang University.',
    signIn: 'Sign in with NTU Google',
    go: 'Go to classes',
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
    about: 'TalkBuddyNTU is a student-built project from Nha Trang University. Tutors are approved one by one, and only NTU accounts can sign in.',
    faqTitle: 'Questions and answers',
    faqLead: 'Tap a question and TalkBuddy replies.',
    faqMore: 'Still curious? Ask us',
    faq: [
      ['Who can join, and what does it cost?', 'Anyone with an NTU Google account. It costs nothing.'],
      ['Are classes recorded?', 'Video and audio are never recorded. The class chat and the tutor’s notes are saved, so the people in the class can read them afterwards.'],
      ['How do I become a tutor?', 'Sign in and choose “Become a tutor”. Tutors are students or lecturers in a foreign-language major, and an admin approves each one.'],
      ['How do I earn points, and what are they for?', 'A class counts when it runs at least 30 minutes and at least 3 students stay for three quarters of it. There is a daily limit. Spend points in the shop, for example on an avatar, a badge or a frame.'],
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
    about: 'TalkBuddyNTU là dự án do sinh viên Trường Đại học Nha Trang xây dựng. Trợ giảng được duyệt từng người, và chỉ tài khoản NTU mới đăng nhập được.',
    faqTitle: 'Hỏi và đáp',
    faqLead: 'Chạm vào câu hỏi, TalkBuddy sẽ trả lời.',
    faqMore: 'Còn thắc mắc? Hỏi chúng mình',
    faq: [
      ['Ai được tham gia và có mất phí không?', 'Bất kỳ ai có tài khoản Google của NTU. Hoàn toàn miễn phí.'],
      ['Lớp học có bị ghi lại không?', 'Hình ảnh và âm thanh không bao giờ bị ghi lại. Tin nhắn trong lớp và ghi chú của trợ giảng được lưu để người trong lớp xem lại.'],
      ['Làm sao để trở thành trợ giảng?', 'Đăng nhập và chọn “Become a tutor”. Trợ giảng là sinh viên hoặc giảng viên ngành ngoại ngữ, và được quản trị viên duyệt từng người.'],
      ['Tích điểm thế nào và điểm dùng để làm gì?', 'Buổi học được tính khi kéo dài ít nhất 30 phút và có ít nhất 3 sinh viên ở lại ba phần tư thời gian. Mỗi ngày có giới hạn. Điểm dùng để đổi trong cửa hàng, ví dụ ảnh đại diện, huy hiệu hoặc khung tên.'],
      ['Nếu tôi không tham gia được thì sao?', 'Hãy trả chỗ trên trang lớp học để người khác đăng ký. Nếu sau 15 phút chưa đến 70% sinh viên đã đặt chỗ có mặt, trợ giảng có thể hủy lớp và gắn cờ cho người vắng. Ba cờ trong một tháng sẽ đóng cửa hàng của bạn 30 ngày.'],
      ['Nếu có người cư xử không đúng mực?', 'Báo cáo từ trang lớp học, kèm tệp hoặc tin nhắn làm bằng chứng. Quản trị viên xem xét, có thể cảnh cáo và thu hồi điểm. Người bị cảnh cáo có 7 ngày khiếu nại tới một quản trị viên khác; bị cảnh cáo nhiều lần sẽ bị khóa tài khoản.'],
    ],
    talk: 'Liên hệ',
    write: 'Bạn có câu hỏi, góp ý hoặc muốn làm trợ giảng? Hãy viết cho chúng mình.',
  },
};

const bubbles = [
  ['Hello!', 'left-2 top-4 bg-primary text-primary-foreground'],
  ['Xin chào!', 'right-4 top-0 bg-cta text-cta-foreground'],
  ['こんにちは', 'left-10 top-32 bg-card'],
  ['你好', 'right-10 top-28 bg-highlight'],
  ['Bonjour', 'left-1/3 top-56 bg-secondary text-secondary-foreground'],
];

const rise = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { duration: 0.5 } };

export function Home({ signedIn = false }: { signedIn?: boolean }) {
  const [lang, setLang] = useState<'en' | 'vi'>('en');
  const t = text[lang];

  return (
    <MotionConfig reducedMotion="user">
      <div lang={lang}>
        <div className="flex justify-end gap-1" role="group" aria-label="Language">
          {(['en', 'vi'] as const).map((l) => (
            <Button key={l} size="sm" variant={l === lang ? 'default' : 'ghost'} aria-pressed={l === lang} onClick={() => setLang(l)}>
              {l.toUpperCase()}
            </Button>
          ))}
        </div>

        <section className="grid items-center gap-8 py-8 md:grid-cols-2 md:py-14">
          <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
            <h1 className="text-5xl leading-tight md:text-6xl">
              {t.title[0]}
              <br />
              <span className="text-primary">{t.title[1]}</span>
            </h1>
            <p className="text-muted-foreground max-w-md text-lg">{t.lead}</p>
            {signedIn ? (
              <Button asChild className="bg-cta text-cta-foreground hover:bg-cta/85 mt-4 h-12 rounded-full px-6 text-base font-bold">
                <Link href="/meetings">{t.go}</Link>
              </Button>
            ) : (
              <form action={signInWithGoogle} className="mt-4">
                <SubmitButton look="cta" className="h-12 rounded-full px-6 text-base">{t.signIn}</SubmitButton>
              </form>
            )}
          </motion.div>
          <div className="relative h-72" aria-hidden="true">
            {bubbles.map(([word, place], i) => (
              <motion.span
                key={word}
                className={`absolute rounded-3xl rounded-bl-sm border px-5 py-3 text-xl font-bold shadow-lg ${place}`}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1, y: [0, -12, 0] }}
                transition={{ default: { delay: 0.3 + i * 0.2, type: 'spring' }, y: { duration: 3 + i * 0.4, repeat: Infinity, ease: 'easeInOut' } }}
              >
                {word}
              </motion.span>
            ))}
          </div>
        </section>

        <section id="how" className="scroll-mt-20 py-6">
          <h2 className="text-center text-2xl">{t.how}</h2>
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
          <h2 className="mt-0 text-2xl">{t.talk}</h2>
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
