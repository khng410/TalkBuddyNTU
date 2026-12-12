import { notFound } from 'next/navigation';
import { requireAdmin, type Profile } from '@/lib/auth';
import { listUsers, setSuspended, setTutorStatus } from '@/lib/users';
import { act, signedIn } from '@/lib/web';

async function tutorStatus(userId: string, status: Profile['tutorStatus']) {
  'use server';
  await act('/admin/users', async () => setTutorStatus((await requireAdmin()).id, userId, status));
}

async function suspend(userId: string, value: boolean) {
  'use server';
  await act('/admin/users', async () => setSuspended((await requireAdmin()).id, userId, value));
}

export default async function Users({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const me = await signedIn();
  if (!me.isAdmin) notFound();
  const { error } = await searchParams;
  return (
    <>
      <h1>People</h1>
      {error && <p className="error" role="alert">{error}</p>}
      <table>
        <thead><tr><th>Name</th><th>Email</th><th>Tutor</th><th>Actions</th></tr></thead>
        <tbody>
          {(await listUsers(me.id)).map((u) => (
            <tr key={u.id}>
              <td>{u.full_name}{u.suspended && ' (suspended)'}</td>
              <td>{u.email}</td>
              <td>{u.tutor_status}</td>
              <td className="row">
                {u.tutor_status !== 'approved' && <form action={tutorStatus.bind(null, u.id, 'approved')}><button>Approve tutor</button></form>}
                {u.tutor_status !== 'none' && <form action={tutorStatus.bind(null, u.id, 'none')}><button>Remove tutor</button></form>}
                <form action={suspend.bind(null, u.id, !u.suspended)}><button>{u.suspended ? 'Restore' : 'Suspend'}</button></form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
