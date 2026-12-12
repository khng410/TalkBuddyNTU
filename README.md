Hi this is the first try to see if the github repo works in the correct way, HIIIHIHI

## First admin

Sign in once, then run this in the Supabase SQL editor:

```sql
update public.profiles set is_admin = true where email = 'you@ntu.edu.vn';
```

## Correcting points

The ledger cannot be edited. To fix a mistake, add a new entry in the Supabase SQL editor:

```sql
insert into public.ledger (user_id, role, amount, kind)
select id, 'student', -10, 'correction' from public.profiles where email = 'someone@ntu.edu.vn';
```
