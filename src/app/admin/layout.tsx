import { LangProvider } from '@/components/lang';

/** Admin pages stay English, so the parts they share with the rest of the site do too. */
export default function Admin({ children }: { children: React.ReactNode }) {
  return <LangProvider lang="en"><div lang="en" className="contents">{children}</div></LangProvider>;
}
