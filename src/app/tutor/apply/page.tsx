import { applyAsTutor } from '@/lib/users';
import { act, signedIn } from '@/lib/web';
import { requireUser } from '@/lib/auth';

async function apply() {
  'use server';
  await act('/tutor/apply', async () => applyAsTutor((await requireUser()).id));
}

export default async function Apply({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const user = await signedIn();
  const { error } = await searchParams;
  return (
    <>
      <h1>Become a tutor</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {user.tutorStatus === 'approved' && <p>You are an approved tutor.</p>}
      {user.tutorStatus === 'pending' && <p>Your application is waiting for an admin.</p>}
      {user.tutorStatus === 'none' && (
        <form action={apply}>
          <p>Tutors are students or lecturers in a foreign-language major. An admin approves each one.</p>
          <button>Apply</button>
        </form>
      )}
    </>
  );
}
