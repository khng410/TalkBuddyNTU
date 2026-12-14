import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Privacy - TalkBuddyNTU' };

const contact = 'ngkhanh4102005@gmail.com';

export default function Privacy() {
  return (
    <>
      <h1>Privacy</h1>
      <p>TalkBuddyNTU is a site where students of Nha Trang University practise speaking with tutors. Last updated 14 December 2026.</p>

      <h2>What we store</h2>
      <ul>
        <li>From your NTU Google account: your name, email address and profile picture link. We never see your password.</li>
        <li>Your classes: what you host or sign up for, when you join and leave, and whether you raised your hand or spoke.</li>
        <li>What you write or send: class chat, notes, ratings, reports, appeals and files you attach as evidence.</li>
        <li>Your points, shop items, warnings and flags, and a log of actions taken on the site.</li>
      </ul>
      <p>Video and audio are sent live and are not recorded. We use cookies only to keep you signed in. We show no ads and sell no data.</p>

      <h2>Who can see it</h2>
      <ul>
        <li>People in your class see your name, video and chat. After the class, those who took part can read the chat, the tutor&apos;s notes and who attended.</li>
        <li>A tutor sees the ratings for their class without the names of who gave them.</li>
        <li>The people who run the site can see accounts, activity, ratings, reports and evidence, to run it and to deal with complaints.</li>
      </ul>

      <h2>Services that handle it for us</h2>
      <p>
        Google (sign-in), Supabase (database and files, in Singapore), Vercel (website, in Singapore), LiveKit (video) and, for emails, Resend.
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
    </>
  );
}
