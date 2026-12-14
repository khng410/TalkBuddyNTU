import type { Metadata } from 'next';
import Link from 'next/link';
import { requireUser } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { myWarnings } from '@/lib/integrity';
import { looksFor } from '@/lib/shop';
import { Name } from './name';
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
              <Link href="/my-meetings">My meetings</Link>
              <Link href="/shop">Shop</Link>
              <Link href="/tutor/apply">{user.tutorStatus === 'approved' ? 'Tutoring' : 'Become a tutor'}</Link>
              {user.adminLevel !== 'none' && (
                <>
                  <Link href="/admin/users">People</Link>
                  <Link href="/admin/cases">Cases</Link>
                  <Link href="/admin/log">Log</Link>
                  <Link href="/admin/flags">Flags</Link>
                  <Link href="/admin/suspicious">Suspicious</Link>
                  {user.adminLevel === 'owner' && (
                    <>
                      <Link href="/admin/items">Items</Link>
                      <Link href="/admin/settings">Points</Link>
                    </>
                  )}
                </>
              )}
              {(await myWarnings(user.id)).length > 0 && <Link href="/appeal">Warnings</Link>}
              <Name name={user.fullName} look={(await looksFor([user.id]))[user.id]} />
              <form action={signOut}><button>Sign out</button></form>
            </nav>
          )}
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
