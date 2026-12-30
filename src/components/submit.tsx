'use client';
import { useT } from '@/components/lang';
import { LoaderCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { cn } from '@/lib/utils';
import { done } from './done';
import { ConfirmDialog } from './ui/alert-dialog';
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
  confirm,
  confirmNote,
  ...props
}: Omit<React.ComponentProps<'button'>, 'type'> & {
  look?: keyof typeof styles;
  /** asked before sending, for what cannot easily be undone */
  confirm?: string;
  /** what saying yes means, under that question */
  confirmNote?: string;
}) {
  const t = useT();
  const { pending, data } = useFormStatus();
  // with several buttons in one form, only the one that was pressed spins
  const mine = pending && (!name || data?.get(name) === value);
  // runs when the sending ends, also when the button leaves the page with it
  useEffect(() => {
    if (mine) return done;
  }, [mine]);
  const [asking, setAsking] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
    <Button
      {...props}
      ref={button}
      type={confirm ? 'button' : 'submit'}
      onClick={confirm ? () => button.current?.form?.reportValidity() && setAsking(true) : props.onClick}
      name={name}
      value={value}
      variant={variants[look]}
      disabled={pending || disabled}
      className={cn('h-10 px-4 transition-transform hover:-translate-y-0.5', styles[look], className)}
    >
      {mine && <LoaderCircle className="animate-spin" aria-hidden="true" />}
      {children}
    </Button>
    {confirm && <ConfirmDialog open={asking} onOpenChange={setAsking} title={confirm} note={confirmNote} variant={look === 'danger' ? 'destructive' : 'default'} confirmLabel={typeof children === 'string' ? children : t('Buy', 'Mua')} onConfirm={() => button.current?.form?.requestSubmit()} />}
    </>
  );
}
