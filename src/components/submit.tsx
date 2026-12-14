'use client';
import { LoaderCircle } from 'lucide-react';
import { useFormStatus } from 'react-dom';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

const styles = {
  main: '',
  cta: 'bg-cta text-cta-foreground hover:bg-cta/85 font-bold',
  quiet: '',
  danger: '',
};
const variants = { main: 'default', cta: 'default', quiet: 'outline', danger: 'destructive' } as const;

/** A form's button: it spins while the form is being sent, so people can tell something is happening. */
export function SubmitButton({
  look = 'main',
  className,
  children,
  disabled,
  name,
  value,
  ...props
}: Omit<React.ComponentProps<'button'>, 'type'> & { look?: keyof typeof styles }) {
  const { pending, data } = useFormStatus();
  // with several buttons in one form, only the one that was pressed spins
  const mine = pending && (!name || data?.get(name) === value);
  return (
    <Button
      {...props}
      type="submit"
      name={name}
      value={value}
      variant={variants[look]}
      disabled={pending || disabled}
      className={cn('h-10 px-4 transition-transform hover:-translate-y-0.5', styles[look], className)}
    >
      {mine && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
  );
}
