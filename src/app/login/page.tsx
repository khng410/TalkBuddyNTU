import { saveName, sendCode, verifyCode } from './actions';

export default async function Login({ searchParams }: { searchParams: Promise<{ step?: string; email?: string; error?: string }> }) {
  const { step, email = '', error } = await searchParams;
  return (
    <>
      <h1>Sign in</h1>
      {error && <p className="error" role="alert">{error}</p>}
      {step === 'code' ? (
        <form action={verifyCode}>
          <p>We sent a 6-digit code to {email}.</p>
          <input type="hidden" name="email" value={email} />
          <label>Code <input name="token" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" required /></label>
          <button>Sign in</button>
        </form>
      ) : step === 'name' ? (
        <form action={saveName}>
          <label>Your full name <input name="fullName" autoComplete="name" minLength={2} maxLength={80} required /></label>
          <p>Others see this name in meetings. It cannot be changed later.</p>
          <button>Continue</button>
        </form>
      ) : (
        <form action={sendCode}>
          <label>NTU email <input type="email" name="email" placeholder="you@ntu.edu.vn" autoComplete="email" required /></label>
          <button>Send me a code</button>
        </form>
      )}
    </>
  );
}
