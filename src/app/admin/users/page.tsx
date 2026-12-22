import { ErrorBanner } from '@/components/error-banner';
import { SubmitButton } from '@/components/submit';
import { notFound } from 'next/navigation';
import { requireAdmin, type Profile } from '@/lib/auth';
import { listUsers, setActive, setAdminLevel, setTutorStatus } from '@/lib/users';
import { act, signedIn } from '@/lib/web';

const TUTOR = { none: 'Not a tutor', pending: 'Waiting for approval', approved: 'Tutor' };

async function tutorStatus(userId: string, status: Profile['tutorStatus']) {
  'use server';
  await act('/admin/users', async () => setTutorStatus((await requireAdmin()).id, userId, status));
}

async function active(userId: string, value: boolean) {
  'use server';
  await act('/admin/users', async () => setActive((await requireAdmin()).id, userId, value));
}

async function adminLevel(userId: string, form: FormData) {
  'use server';
  await act('/admin/users', async () => setAdminLevel((await requireAdmin()).id, userId, String(form.get('level')) as Profile['adminLevel']));
}

export default async function Users({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const me = await signedIn();
  if (me.adminLevel === 'none') notFound();
  const { error } = await searchParams;
  return (
    <>
      <h1>People</h1>
      <ErrorBanner error={error} />
      <div className="table-box">
      <table className="people">
        <thead><tr><th>Name</th><th>Email</th><th>Tutor</th><th>Actions</th></tr></thead>
        <tbody>
          {(await listUsers(me.id)).map((u) => (
            <tr key={u.id}>
              <td>{u.full_name}{!u.is_active && ' (deactivated)'}</td>
              <td>{u.email}</td>
              <td>{TUTOR[u.tutor_status as Profile['tutorStatus']]}</td>
              <td>
                <div className="row min-w-max">
                {u.tutor_status !== 'approved' && <form action={tutorStatus.bind(null, u.id, 'approved')}><SubmitButton>Approve tutor</SubmitButton></form>}
                {u.tutor_status === 'approved' && <form action={tutorStatus.bind(null, u.id, 'none')}><SubmitButton look="quiet" confirm={`Remove ${u.full_name} as a tutor?`}>Remove tutor</SubmitButton></form>}
                {me.adminLevel === 'owner' && (
                  <form action={adminLevel.bind(null, u.id)} className="row">
                    <select name="level" defaultValue={u.admin_level} aria-label={`Admin level of ${u.full_name}`}>
                      <option value="none">Not an admin</option>
                      <option value="moderator">Moderator</option>
                      <option value="owner">Owner</option>
                    </select>
                    <SubmitButton look="quiet" confirm={`Change the admin level of ${u.full_name}?`}>Set</SubmitButton>
                  </form>
                )}
                <form action={active.bind(null, u.id, !u.is_active)}><SubmitButton look={u.is_active ? 'danger' : 'quiet'} confirm={u.is_active ? `Deactivate ${u.full_name}? They cannot use the site until reactivated.` : undefined}>{u.is_active ? 'Deactivate' : 'Reactivate'}</SubmitButton></form>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </>
  );
}
