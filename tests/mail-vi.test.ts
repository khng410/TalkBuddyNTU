import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { bothLanguages } from '@/lib/mail-vi';

/**
 * The mails as the database has them now: read from the migrations, so a changed text there fails here.
 * `%s` and the joined parts are filled in with dates, links and words of the right kind.
 */
const DATE = '30 Dec 2026 18:30';
const sql = readdirSync('supabase/migrations').sort().map((f) => readFileSync(`supabase/migrations/${f}`, 'utf8')).join('\n');
const latest = new Map<string, string>();
for (const [, rest] of sql.matchAll(/insert into public\.emails \(to_user, subject, body\)([\s\S]*?);\n/g)) {
  const [, subject, , format, plain] = /'([^']+)'(?: \|\| [\w.]+)?,\s*(?:(format\()E'((?:[^']|'')*)'|((?:E?'(?:[^']|'')*'|p_reason|\s|\|\|)+))/.exec(rest) ?? [];
  if (!subject) throw new Error(`a mail this test cannot read: ${rest.slice(0, 200)}`);
  const text = format ?? plain.replace(/p_reason/g, "'%s'").replace(/'\s*\|\|\s*E?'/g, '').trim().replace(/^E?'|'$/g, '');
  latest.set(subject, text.replaceAll('\\n', '\n').replaceAll("''", "'"));
}
const fill = (body: string) =>
  body
    .replaceAll('/%s', '/1a2b')
    .replace(/(Reason: |Your appeal was )%s/g, (_, before: string) => before + (before === 'Reason: ' ? 'bận thi\nvà ốm' : 'not accepted'))
    .replace(/((?:on|starts at|time:|Time:|Before:|until|before) )%s/g, `$1${DATE}`)
    .replace(/%s \(Vietnam time\)/g, `${DATE} (Vietnam time)`)
    .replaceAll('%s', 'Du lịch');

test('all twelve mails are known', () => expect(latest.size).toBe(12));

test.each([...latest])('“%s” is sent in Vietnamese first, with the English below', (subject, body) => {
  const english = { subject: subject.endsWith(': ') ? `${subject}Du lịch` : subject, body: fill(body) };
  const mail = bothLanguages(english);
  expect(mail.subject).not.toBe(english.subject);
  const [vietnamese, rest] = mail.body.split('\n\n---\nIn English:\n\n');
  expect(rest).toBe(english.body);
  // no English word left over, no part lost
  expect(vietnamese).not.toMatch(/undefined|Reason|class|Vietnam time|Dec/);
  if (english.body.includes(DATE)) expect(vietnamese).toContain('18:30, 30/12/2026');
  for (const link of english.body.match(/\{site\}[\w/]*/g) ?? []) expect(vietnamese).toContain(link);
  if (english.body.includes('bận thi')) expect(vietnamese).toContain('bận thi\nvà ốm');
});

test('a mail we do not know is sent as it was written', () => {
  const mail = { subject: 'Hello', body: 'Something new' };
  expect(bothLanguages(mail)).toEqual(mail);
});
