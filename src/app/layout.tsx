import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { signOut } from './login/actions';
import './globals.css';

export const metadata: Metadata = { title: 'TalkBuddyNTU', description: 'Practise speaking with tutors at Nha Trang University' };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser().catch((e) => {
    if (e instanceof AppError) return null;
    throw e;
  });
  return (
    <html lang="en">
      <body>
        <header>
          <Link href="/"><strong>TalkBuddyNTU</strong></Link>
          {user && (
            <nav>
              <Link href="/meetings">Meetings</Link>
              {user.tutorStatus !== 'approved' && <Link href="/tutor/apply">Become a tutor</Link>}
              {user.isAdmin && <Link href="/admin/users">People</Link>}
              <span>{user.fullName}</span>
              <form action={signOut}><button>Sign out</button></form>
            </nav>
          )}
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
