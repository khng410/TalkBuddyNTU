-- What the tutor says about the class, shown on its page before booking. Empty for none.
alter table public.meetings add column about text not null default '' check (char_length(about) <= 1000);
