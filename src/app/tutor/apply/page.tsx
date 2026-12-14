import { applyAsTutor } from '@/lib/users';
import { act, signedIn } from '@/lib/web';
import { requireUser } from '@/lib/auth';
import { listBlocked, unblock } from '@/lib/safety';

async function apply() {
  'use server';
  await act('/tutor/apply', async () => applyAsTutor((await requireUser()).id));
}

async function unblockStudent(studentId: string) {
  'use server';
  await act('/tutor/apply', async () => unblock((await requireUser()).id, studentId));
}

export default async function Apply({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn();
  const { error } = await searchParams;
  const blocked = user.tutorStatus === 'approved' ? await listBlocked(user.id) : [];
  return (
    <>
      <h1>Tutoring</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {user.tutorStatus === 'approved' && <p>You are an approved tutor.</p>}
      {user.tutorStatus === 'pending' && <p>Your application is waiting for an admin.</p>}
      {user.tutorStatus === 'none' && (
        <form action={apply}>
          <p>Tutors are students or lecturers in a foreign-language major. An admin approves each one.</p>
          <button>Apply</button>
        </form>
      )}
      {blocked.length > 0 && (
        <>
          <h2>Blocked students</h2>
          <ul>
            {blocked.map((s) => (
              <li key={s.id} className="row">
                {s.name}
                <form action={unblockStudent.bind(null, s.id)}><button>Unblock</button></form>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
