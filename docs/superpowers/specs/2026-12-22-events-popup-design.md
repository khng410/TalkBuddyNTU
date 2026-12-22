# Events tab and 30-day gift pop-up

## Context
The 30-day gift is live (PR #30 merged), but people only see it if they open their profile. The owner wants a pop-up that shows it, and a separate tab for events.

**Goals:** people notice the gift; owners can post events themselves.
**Not goals:** event sign-up, reminders or emails, pictures, event rewards, a pop-up for owner events.
**Would be a failure:** the pop-up covers a live class, or comes back within 24 hours after being ticked away.

## Chosen by the owner
- Events are created by owners (title, text, dates), not only the gift.
- The pop-up appears each time the site is opened (people stay signed in, so "on login" would rarely happen).
- Events is a fifth bottom tab on phones.

## Design brief (impeccable shape)

**Who and why:** a student on a phone, between classes. The pop-up says how far along they are and gets out of the way; Events is where to look later; the admin page is for an owner writing an announcement.

**Direction:** nothing new. Same cards, colours, light and dark, Gió and `Gift` icon as the rest of the site.

**Pop-up:** low on a phone (within thumb reach), centred on a computer. Gió waiting beside the title.

    (Gió)  30-day gift              [x]
    Day 12 of 30 · 18 to go
    ● ● ● ● ● ● ● ● ● ●
    ● ● ○ ○ ○ ○ ○ ○ ○ ○
    ○ ○ ○ ○ ○ ○ ○ ○ ○ (gift)
    [          See events          ]
    [ ] Do not appear again for 24 hours

- X, Escape or tapping outside closes it until the next opening. With the box ticked, any way of closing hides it for 24 hours on that device.
- Not shown in a class room, on `/events`, or on the day the gift arrives (the "You got <name>!" message covers it).
- Day 30 with no gift ready: "30 days done. Your gift is on its way."
- A short fade in, none with reduced motion. Focus stays inside; X and the tick row are at least 44px.

**Events page** (`/events`, title "Events"): the gift card first, then owner events, soonest first, each a card with "On now, until 3 Jan" or "From 10 Jan", title, text (line breaks kept, long words wrap). Ended events are hidden. None: "No other events right now." Expect 0 to 5.

**Admin > Events** (owners): the add form on top, each event below folded (`components/fold.tsx`) to edit or delete. A refused save keeps what was typed (`attempt()` from `lib/web.ts`, as the tutor form does). Title up to 120 characters, text up to 2000, last day not before the first.

**Phone tabs:** Classes, My classes, Shop, Events, Profile. Computer: an "Events" header link.

**Avoid:** covering a class, a second pop-up for owner events, anything that hides the way to close.

My calls, to check: the gift card **moves** from the profile to Events; only owners (not moderators) manage events; the 24-hour choice is kept in the browser.

## Approaches
- **Events in a new table, written from an admin page (chosen)**: owners need no code change.
- Events hard-coded in the page: no database work, but the owner asked to create them.
- 24-hour choice in the database: follows the person across devices, but needs more schema for little gain.
