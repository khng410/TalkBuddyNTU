import type { Metadata } from 'next';
import { contact } from '@/components/contact';

export const metadata: Metadata = { title: 'Privacy - TalkBuddyNTU' };

export default function Privacy() {
  return (
    <div className="max-w-prose">
      <h1>Privacy</h1>
      <p>TalkBuddyNTU is a site where students of Nha Trang University practise speaking with tutors. Last updated 30 December 2026.</p>

      <h2>What we store</h2>
      <ul>
        <li>From your NTU Google account: your name, email address and profile picture link. We never see your password.</li>
        <li>A personal Google address, if you link one to keep your account after graduation. We use it to sign you in and to send notices.</li>
        <li>If you apply to be a tutor: your major, year, languages, certificate and your reasons, and a certificate photo if you add one. Only you and admins see them. The photo is deleted once your application is decided.</li>
        <li>Your classes: what you host or sign up for, when you join and leave, and whether you raised your hand. During your turn to speak, also whether you asked for help or passed: only the tutor sees it, and we keep only the latest one of the class.</li>
        <li>How many seconds you spoke in each class, worked out from the video service&apos;s signal that someone is speaking, never the sound itself. Only you see the number, on My progress. When no speech was detected, the tutor sees that next to your name in the list for giving points.</li>
        <li>When you last finished practising from a class&apos;s notes, so the reminder on the Classes page goes away.</li>
        <li>Which words and mistakes from your classes&apos; notes you said you know, and the day each comes back in your word reef. We keep a code for each line, not its text.</li>
        <li>Class requests you make or join. Other people see how many are waiting, not who. Admins can see who asked, joined or left. When a tutor hosts the class, the tutor sees who is booked.</li>
        <li>What you write or send: class chat, notes (your own notes can start once you have booked a class, and only you see them on the site), ratings, reports, appeals and files you attach as evidence.</li>
        <li>A photo of your own, if you upload one as your avatar. We keep only a small square copy, until you delete it on your profile page.</li>
        <li>When you want the class reminder email, or that you turned it off. The theme, motion and sound choices in Settings, and your music genre and volume, stay in your browser.</li>
        <li>Your points, shop items, warnings and flags, and a log of actions taken on the site.</li>
        <li>Gió&apos;s weekly letters to you, and whether you let an AI help write them. Only you see your letters on the site.</li>
        <li>If you share a win: a link to a page for it, and whether it shows your name and avatar, until you delete it in Settings.</li>
        <li>The last day you opened the site while signed in, and how many days in a row, for the 30-day gift.</li>
        <li>Your daily challenge ticks and the day of the last one. A speaking challenge is recorded on your device only and is never sent to us.</li>
      </ul>
      <p>Video and audio are sent live and are not recorded. We use cookies only to keep you signed in. We show no ads and sell no data.</p>

      <h2>Who can see it</h2>
      <ul>
        <li>People in your class see your name, video and chat. After the class, those who took part can read the chat, the tutor&apos;s notes and who attended.</li>
        <li>If you use your own photo as your avatar, it shows next to your name, and signed-in people can see it.</li>
        <li>
          Anyone with the link can see a win you share. Your name and avatar (your own photo, if you use one) are on it only if you switch them on.
          You can hide them or delete the link in Settings, but Facebook, X and other apps may keep a copy, and so may anyone who saved the picture.
        </li>
        <li>A tutor sees the ratings for their class without the names of who gave them.</li>
        <li>The people who run the site can see accounts, activity, ratings, reports and evidence, to run it and to deal with complaints.</li>
      </ul>

      <h2>AI</h2>
      <p>
        Only if you say yes, an AI (DeepSeek V4.1 Flash) helps write Gió&apos;s weekly letter to you. We send it the topics, languages and levels of
        your classes, how many you came to, your minutes and turns to speak, your next class, and the words and mistakes your tutors wrote down. We do not send your
        name, email, private notes or class chat. Tutors are asked to leave names out of their notes, but one could still be in them. You can turn
        this off in Settings at any time. The facts go through Vercel, which does not keep
        them, to one of three companies in the United States that run this AI: Baseten, Together AI or Fireworks AI. They do not go to DeepSeek, the company in
        China that made it, and we allow no use of them to train AI.
      </p>

      <h2>Services that handle it for us</h2>
      <p>
        Google (sign-in), Supabase (database and files, in Singapore), Vercel (website, in Singapore), LiveKit (video), Resend (emails) and, if you
        allow it, Baseten, Together AI or Fireworks AI (Gió&apos;s letters).
        These services may keep technical records such as your IP address.
      </p>

      <h2>How long we keep it</h2>
      <p>
        The activity log and sent emails are deleted after one year, and evidence one year after its report. Other information is kept while the
        site is running, unless you ask us to delete it.
      </p>

      <h2>Your choices</h2>
      <p>
        You can ask for a copy of your information, a correction or deletion. Some records, such as points history, may have to be kept. Write to{' '}
        <a href={`mailto:${contact}`}>{contact}</a>.
      </p>
    </div>
  );
}
