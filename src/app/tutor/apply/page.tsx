import { getT } from '@/lib/lang-server';
import { count } from '@/lib/count';
import { PageError } from '@/components/page-error';
import { SubmitButton } from '@/components/submit';
import { getSettings } from '@/lib/shop';
import { applicationOf, pickedLanguages, submitApplication } from '@/lib/tutor';
import { act, attempt, signedIn } from '@/lib/web';
import { requireUser } from '@/lib/auth';
import { listBlocked, unblock } from '@/lib/safety';
import { Answers } from './answers';
import { ApplyForm } from './form';

async function apply(_: { error: string }, form: FormData) {
  'use server';
  return attempt('/tutor/apply', async () => {
    const field = (name: string) => String(form.get(name) ?? '');
    const photo = form.get('photo');
    await submitApplication(
      (await requireUser()).id,
      {
        major: field('major'),
        year: field('year'),
        languages: pickedLanguages(form),
        certificate: field('certificate'),
        why: field('why'),
        agreed: form.get('agreed') === 'on',
      },
      photo instanceof File && photo.size > 0 ? Buffer.from(await photo.arrayBuffer()) : undefined,
    );
  });
}

async function unblockStudent(studentId: string) {
  'use server';
  await act('/tutor/apply', async () => unblock((await requireUser()).id, studentId));
}

export default async function Apply({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const t = await getT();
  const user = await signedIn();
  const { error } = await searchParams;
  const blocked = user.tutorStatus === 'approved' ? await listBlocked(user.id) : [];
  const [sent, settings] = await Promise.all([applicationOf(user.id), getSettings()]);
  return (
    <>
      <h1>{t('Tutoring', 'Trợ giảng')}</h1>
      <PageError error={error} />
      {user.tutorStatus === 'approved' && <p>{t('You are an approved tutor.', 'Bạn đã được duyệt làm trợ giảng.')}</p>}
      {user.tutorStatus !== 'approved' && (
        <p>
          {t(
            `Tutors host small online speaking classes. You earn ${count(settings.tutor_points, 'point')} for each class that counts, to spend in the tutor shop. Tutors are students or lecturers in a foreign-language major, and an admin approves each one.`,
            `Trợ giảng mở các lớp luyện nói nhỏ trên mạng. Bạn nhận ${settings.tutor_points} điểm cho mỗi lớp được tính, để dùng trong cửa hàng trợ giảng. Trợ giảng là sinh viên hoặc giảng viên ngành ngoại ngữ, và từng người đều do quản trị viên duyệt.`,
          )}
        </p>
      )}
      {user.tutorStatus === 'none' && sent?.declineReason && <p className="error">{t('Your last application was not approved:', 'Đơn trước của bạn chưa được duyệt:')} {sent.declineReason}</p>}
      {user.tutorStatus === 'pending' && sent && (
        <>
          <p><strong>{t('Waiting for review.', 'Đang chờ duyệt.')}</strong> {t('We will email you.', 'Chúng tôi sẽ gửi email cho bạn.')}</p>
          <Answers userId={user.id} details={sent} t={t} />
        </>
      )}
      {user.tutorStatus === 'pending' && !sent && <p>{t('Please add your details so an admin can review you.', 'Hãy điền thông tin để quản trị viên xét duyệt.')}</p>}
      {(user.tutorStatus === 'none' || (user.tutorStatus === 'pending' && !sent)) && <ApplyForm old={sent} action={apply} />}
      {blocked.length > 0 && (
        <>
          <h2>{t('Blocked students', 'Sinh viên đã chặn')}</h2>
          <ul>
            {blocked.map((s) => (
              <li key={s.id} className="row justify-between">
                {s.name}
                <form action={unblockStudent.bind(null, s.id)}><SubmitButton look="quiet">{t('Unblock', 'Bỏ chặn')}</SubmitButton></form>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
