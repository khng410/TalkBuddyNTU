# Decision log

One row per decision, so it can be traced later. **Owner** = the project owner decided. **Claude** = Claude
decided, or proposed it and the owner approved the document that contained it. Add new rows at the end of the
matching table; when a decision is replaced, mark the old row instead of deleting it.

Decisions made before 2026-12-13 are in the design files in `superpowers/specs/`, where *(proposed)* marks
Claude's suggestions.

## Google sign-in (2026-12-13)

### Direction

| # | Decision | Who | Why |
|---|---|---|---|
| 1 | Sign in with Google only, replacing emailed codes | Owner, from four options; Claude recommended it | Codes depend on a small email allowance and a class would likely hit sign-in limits; NTU mail runs on Google. Rejected: keep codes; Google plus codes; email and password |
| 2 | Use the official name from the NTU account | Owner | Typed names could be anything, though the design says real names are shown |
| 3 | No password or reset screen in TalkBuddyNTU; students recover the NTU account with Google or NTU IT | Follows from 1 | The password belongs to the NTU account |

### Design (approved by the owner)

| # | Decision | Who | Why |
|---|---|---|---|
| 4 | Name updates at every sign-in and cannot be edited | Claude | A correction by NTU carries through |
| 5 | Name read from the Google identity, not `user_metadata` | Claude | A signed-in user can edit `user_metadata` |
| 6 | Google always asks which account to use | Claude | Shared computers |
| 7 | Email sign-in off online, on locally | Claude | Otherwise codes could still be requested; tests use it |
| 8 | No name from Google: refuse the sign-in | Claude | Others must see a real name |
| 9 | No automatic sign-out after inactivity | Claude | Left out of this change; still open |

### Building

| # | Decision | Who | Why | Cost if wrong |
|---|---|---|---|---|
| 10 | Claude builds in one session, one independent review at the end | Owner | Cheaper than a helper per task | Problems found later |
| 11 | Commit on `feature-branch`, do not push or merge | Owner approved the commits; Claude held the push | It is the open pull request | None |
| 12 | Database check stays the only domain rule; `hd` is a hint | Claude | `hd` can be changed by the visitor | None |
| 13 | Return address taken from the request's origin, not `SITE_URL` | Claude | Avoids a mismatch between `localhost` and `127.0.0.1`; Supabase allows only listed addresses | Unlisted addresses cannot sign in |
| 14 | A session with no Google identity is refused | Claude | Only Google supplies the name | Email-only accounts cannot enter |
| 15 | A failed code exchange does not sign out | Claude | A refreshed address must not end a working session | None known |
| 16 | Failed sign-ins log a fixed message, not the provider's text | Claude | That text comes from the address bar | Less detail when debugging |
| 17 | Names: repeated spaces collapsed, cut at 80 characters | Claude | Same limit as before | Very long names are cut |
| 18 | Raise Supabase's token limit instead of forwarding each user's address | Claude | One setting, no code | A large class could still be refused |
| 19 | Delete the two emailed-code templates | Claude | Nothing sends them online | Local test emails use Supabase's default text |
| 20 | Secret check also blocks Google client secrets | Claude | The repository is public | None |
| 21 | `skip_nonce_check` on for local Google sign-in only | Claude | Local Supabase needs it | None online |
| 22 | Real Google test left to the owner | Claude | No Google key or NTU account was available | A difference in Google's replies shows on the first try |
| 23 | Drop the extra env-loading command from the plan | Claude | Local Supabase reads `.env.local` itself (checked with a dummy ID, then removed) | None |
| 24 | Leave three small review findings unfixed | Claude | Not serious; listed below | See below |
| 25 | ~~Design note and plan left uncommitted~~ (replaced by 29) | Claude | The owner had not asked for that commit | They could be lost |
| 26 | Google audience: Internal if NTU IT can host the key, otherwise External (proposed, not yet decided) | Claude | Internal needs the project inside NTU's Google organization; External with only email and profile needs no scope review | External: Google may show the Supabase address instead of the app name |
| 27 | Stay in Google "Testing" mode with listed test users for local testing; publish when the site is online (proposed) | Claude | Publishing is blocked until the branding page is complete, and local testing does not need it | Only listed users can sign in until published |
| 28 | Log a failed sign-in only when Google has confirmed who it was; replaces part of 16 | Owner, from two options; Claude recommended it | The other failures arrive as an address anyone can type, so rows could be faked | No record of cancels or of accounts refused at Google |
| 29 | Commit the fix with the design note, plan and this log, and push to the pull request | Owner asked to commit and push; Claude included the documents | The fix changes the note and log, and tracing needs them in the repository | They are public |

## Putting it online (2026-12-13)

| # | Decision | Who | Why | Cost if wrong |
|---|---|---|---|---|
| 30 | Supabase region: Southeast Asia (Singapore) | Claude proposed, owner chose it | Closest to Nha Trang | Moving means a new project |
| 31 | GitHub repository is connected to Supabase, with "Deploy to production" off (seen 2026-12-13) | Owner connected it; Claude advised keeping the deploy off until the first merge works | The online database changes only when someone runs the push | New database files must be pushed by hand |
| 32 | Push the database with `npx supabase db push --remote`; the README lacked `--remote` (fixed 2026-12-14) | Claude | The installed CLI targets the local database by default | Following the README changes nothing online |
| 33 | Supabase token rate limit raised from 150 to 600 per 5 minutes | Claude proposed, owner saved it; carries out 18 | A class signs in through one server address | Untested with a class; may need raising again |
| 34 | Vercel Node.js version 22.x instead of the default 26.x | Claude proposed, owner set it (seen 2026-12-14) | The version the tests run on locally | Must move up when 22 is retired |
| 35 | Vercel function region: Singapore (`sin1`) | Claude proposed, owner set it (confirmed live 2026-12-14) | Next to the database | Slow pages if it was not saved |
| 36 | Merge pull request #1 into `main`, which publishes the site | Owner asked, after Claude listed the steps | Needed before step 5 and sign-in testing | The site is public; only Google test users can sign in |
| 37 | For the solo video test, the owner was made an approved tutor directly in the database; to be undone after the test | Claude proposed, owner ran it (2026-12-14) | The app does not let anyone approve their own application | A self-approved tutor stays if not undone, with no log row |
| 38 | Add a public `/privacy` page, linked from sign-in, with the owner's Gmail as the contact | Owner chose the address; Claude wrote the text from the code | Google would not let the app be published without finishing its branding page, and students should know what is stored | The address is public; the text is not legally reviewed |
| 39 | Buy `talkbuddyntu.com` through Vercel and make it the site's address | Owner decided and paid; Claude suggested the name | A sending domain is needed for email, and the address is the project's own | About $12 a year; the address and email stop if it lapses |
| 40 | Times in the downloaded log CSV are Vietnam time; the database stays in UTC | Owner asked; Claude advised keeping the database as is | The site already shows Vietnam time everywhere else | Files downloaded before this are in UTC |
| 41 | Send email through Resend from `no-reply@talkbuddyntu.com` | Claude proposed, owner set it up and tested it (2026-12-14) | The app already supports it, and it needs an owned domain | Mail can be filtered as spam; the free plan has a daily limit |
| 42 | Back up the online database every Sunday at 20:00 with a scheduled job on the owner's Mac, kept outside the repository; not GitHub Actions | Claude proposed, owner asked for it (2026-12-14) | The free plan makes no backups, and files saved by Actions on a public repository can be downloaded by others | A week is missed if the Mac is off; restoring has not been tried; evidence files are not included |
| 43 | Students may use mic and camera unless the tutor turns them off; they choose both on a preview screen; the tutor can act on one or all; "Raise hand" always shows | Owner asked (2026-12-14) | Students practise more without asking before each sentence | Open mics can be noisy |
| 44 | The tutor's points list has everyone ticked, and after 24 hours everyone present long enough is paid; the memo drops "Spoke" | Claude proposed, owner approved | With open mics the app cannot know who spoke | A silent student is paid if the tutor does not untick them |
| 45 | The preview starts with the mic off and the camera on, and remembers nothing | Claude | The owner left the mic to the student; off avoids surprise noise | One extra click for students who want to talk |
| 46 | Put the open-mic change online without a browser test: backup, then database (0019, 0020), then push to `main` | Owner asked (2026-12-14); order by Claude | No class was scheduled or running; the old code works with the new database, not the reverse | Screens never tried in a browser; roll back with Vercel Instant Rollback |
| 47 | A "Removed" list with "Let back in", in the room and on the meeting page; refused when the class is full or the student is blocked | Owner asked; Claude proposed the design, owner approved | A tutor can remove someone by accident | The freed seat can be booked before the tutor notices |
| 48 | After "Block", the meeting page says who was blocked | Owner asked | The button gave no sign that it worked | None |
| 49 | Put rows 47 and 48 online while a class was live | Owner asked for "now"; Claude went ahead after seeing the class | No database change, and a deploy does not cut the video call | Open room pages may need a reload |
| 50 | In the class room: a message and a soft tone for raised hands, joins and leaves (tutor) and for mic, camera and removal changes (student); "Done" with no sound after a button; a "Mute sounds" button | Owner asked; Claude proposed the list, owner approved | People could not tell that something had happened | Nothing alerts anyone who is away from the room page |
| 51 | One button each for all mics and all cameras; its label follows the class setting | Owner asked | Two opposite buttons side by side were clutter | A student changed one by one does not change the label |
| 52 | Put rows 50 and 51 online | Owner asked (2026-12-14) | No class was scheduled or live, and there is no database change | Screens not tried in a browser before going live |
| 53 | The student's preview screen hides "Mute sounds", "Raise hand" and the chat until they join; the tutor's notes about mic and camera stay | Owner asked (the three items); Claude kept the notes | Nothing to do with them before joining | None |
| 54 | Turn on `adaptiveStream` and `dynacast` in the class room | Claude found it while checking the free plan limits, owner approved | Full-size video to every viewer could use most of LiveKit's free 50 GB in one full class | Small tiles get a smaller, softer picture; the saving is an estimate until measured |
| 55 | Put row 54 online while a 30-minute class was live | Owner asked; Claude went ahead as before (row 49) | A deploy does not cut the video call | Open tabs use the old video settings until reloaded |
| 56 | TEMPORARY: a class counts with 1 student instead of 3, for one live points test; set it back to 3 afterwards | Claude proposed; owner approved, and again after Claude Code's safety check blocked the first try | The owner has only one student account | Until reverted, any live class can earn points with one student |
| 57 | TEMPORARY: a class counts after 5 minutes instead of 30, for the same points test | Owner asked | Waiting 35 minutes only to test is not worth it | Until reverted, a very short class earns points; a tutor leaving after 5 minutes ends the class |
| 58 | Minimums put back to 30 minutes and 3 students | Claude, as agreed with the owner | The points test passed: both accounts got points | The test points stay in the history |
| 59 | Put off adding a second owner; arrange it later with NTU IT | Owner | Needs an NTU account for it | Meanwhile only one person handles the site; the Supabase SQL editor can still make another NTU account an owner |
| 60 | Put off asking the university for approval and asking Vercel about non-commercial use | Owner | To be done later | Students should not be invited before both are answered |
| 61 | Restore by building the database from the repository and loading only the data; steps in the README | Claude, after testing both ways | All rows load either way, but the schema file alone left the browser key with access, no NTU-only rule and no scheduled job | Needs the repository as well as the backup; not tried on an online project |
| 62 | Later: move the Google button onto the site so sign-in stops showing the Supabase address | Claude proposed, owner chose to do it later | Free, unlike a Supabase custom domain (about $35 a month) | Until then students see an unfamiliar address; that the change removes it is expected, not confirmed |
| 63 | Prove ownership of the domain to Google with a TXT record in Vercel DNS | Owner asked, Claude added it (2026-12-14) | Needed for Google search and later for brand verification | Removing the record loses the verification |
| 64 | The weekly job also saves an encrypted disk image in the owner's iCloud Drive; the password is in the Mac's Keychain and kept elsewhere by the owner | Owner chose iCloud; Claude set it up and tested it (2026-12-14) | Losing the Mac would lose the only backups | Useless if the password is lost; depends on the Apple account |

## UI/UX redesign (2026-12-14)

| # | Decision | Who | Why | Cost if wrong |
|---|---|---|---|---|
| 65 | Rebuild the screens with a ready-made design kit (Tailwind, shadcn and an animation library) | Owner chose it; Claude recommended our own theme on the current screens | For the faculty software competition (submit by 2026-12-18, final 2026-12-26) the owner wants a more polished look and accepted the trade-off | Every screen is rewritten in a few days, so things may break; completeness and stability are worth 25 of 100 points, design 15 |
| 66 | Look: "Ocean" (navy, teal, coral, pale sea; speech bubble with a wave) | Owner chose it from three mockups; Claude recommended it | Calm and trustworthy, and it ties to Nha Trang | The logo and colours are used on every screen, so changing later means another pass |
| 67 | Add a public `/about` page with the same content as the home page, for the About and Contact links | Claude, while building | `/` sends signed-in people to their classes, so those links would have gone nowhere | One more public page |
| 68 | Typeface: Be Vietnam Pro | Claude | It has Vietnamese letters and suits the look | Easy to swap |
| 69 | Redo the tutor, admin and video room screens on 2026-12-14 instead of 19-25 | Claude | The student screens finished early, and half-styled screens would show to judges | More changed code goes into the submission; only checked on the local copy |
| 70 | Check the screens with made-up people in the local database and a hidden Chrome, not the owner's Google account | Claude | The browser extension would not control its tabs | A real Google sign-in has not been retried with the new screens |
| 71 | "Why we exist" is an animated sea scene (clouds, seagulls, waves, coral reef, sand; a night sea in dark mode), hand-drawn in SVG and CSS | Owner asked for the sea, clouds, sand, coral reef and seagulls; Claude drew it | More attractive, and it continues the Ocean look | Movement may distract or be slow on old phones; it stops for people who reduce motion |
| 72 | Add an FAQ to the home page (English and Vietnamese) and top-bar links "How it works" and "FAQ"; no blog, team or testimonials | Claude proposed, owner approved | Answers the doubts of a new student or judge, and shows the reporting and appeals that visitors could not see | The answers go out of date if the rules change |
| 73 | "How it works" is a sailing route: a boat travels between the three steps | Owner asked for a more attractive section; Claude designed it | Continues the Ocean look and shows the steps as a journey | More movement on the home page; it stops for people who reduce motion |
| 74 | Links to a section of the home page are plain browser links, not Next's Link | Claude, after a browser test | Next's Link opened the page without scrolling, and did nothing on a second click | Those clicks from other pages reload the whole page |
| 75 | Six icons drawn for the app replace the stock icons and emoji in "How it works" and "Why we exist" | Owner asked; Claude drew them | Gives the app its own look, and emoji differ between devices | Hand-drawn icons may look less polished than a professional set |
| 76 | The FAQ looks like a chat (one answer open at a time), and every page gets a back-to-top button after scrolling down | Owner asked; Claude designed it | More attractive, and easier to get back up a long page | The button can cover content at the right edge; room pop-ups moved higher to stay clear of it |
| 77 | The boat is larger and rides above the icons; on phones it appears below each icon in turn | Owner asked; Claude chose the phone behaviour | The whole boat must be visible, and the phone's route runs through the icons | On phones it hops rather than sails |
| 78 | Up to tablet width (under 1024 px) the top bar uses the slide-out menu; the name shows only on wide screens | Claude, found while checking before publishing | "My classes" wrapped at 768 px and long names crowded the bar | One more tap on tablets |
| 79 | Commit the redesign and publish it | Owner asked (2026-12-14); order by Claude: tests, class check, backup, push | Needed online for the competition; no database change and no class was scheduled or live | A real Google sign-in had not been retried with the new screens; roll back with Vercel Instant Rollback |

## Competition documents (2026-12-14)

| # | Decision | Who | Why | Cost if wrong |
|---|---|---|---|---|
| 80 | Write the submission documents in Vietnamese, sources in `docs/nop-bai/` | Owner | For the faculty competition | A faculty template, if there is one, would replace the layout |
| 81 | Call a tutor "trợ giảng" in the documents | Claude | The site's Vietnamese text uses it | None |
| 82 | Keep the Word copies, with name, student ID and class, outside the repository in `~/TalkBuddyNTU-nop-bai/` | Claude | The repository is public | They are not backed up with the code |
| 83 | Make the Word files with a small script, not a new tool | Claude | No installed converter keeps the pictures | Layout is simple; final touches are done in Word |
| 84 | Take the document screenshots on a local copy with made-up people and drawn avatars in place of cameras | Owner asked for made-up people; Claude did the rest | No real person appears in the submission or the public repository | The pictures do not show real use; the captions say so |
| 85 | Check the install guide on a fresh copy with its own database name, and write the online part from the README without re-running it | Claude | The local steps are what a judge can try; re-creating the online services needs new accounts | An online step could be out of date |
| 86 | Replace the test line at the top of the README with a Vietnamese introduction, then commit and publish the documents | Owner approved; Claude proposed it | Judges will read the source | The push republishes the site; no code or database change |
| 87 | Correct the home page FAQ: a student is flagged only when the tutor cancels for poor turnout, not for every missed booking | Claude found it, owner asked for the fix and to publish it | The FAQ did not match what the app does | Text only |
| 88 | Write the pledge ourselves, with the AI declaration, kept outside the repository | Owner asked (no faculty form found); Claude wrote the wording | The submission needs a signed pledge | The faculty may expect its own wording |

## Living sea design (2026-12-14)

| # | Decision | Who | Why | Cost if wrong |
|---|---|---|---|---|
| 89 | One layout, with sea scenery that follows Nha Trang time; not two full layouts | Claude proposed, owner approved | The owner wants the look to switch by itself; two layouts would not fit before 18/12 | Less variety than asked for |
| 90 | A seagull guide, Gió, and the sea on signed-in pages, with moments for booking, points and finished classes | Owner asked for signature sea things and emotion; Claude designed it | The inside screens had none of the theme | More drawing and motion to check in a few days |
| 91 | Sea strip, Gió, booking, shop and class list by 17/12; video room and the rest 19-25/12 | Claude proposed, owner approved | Stability is worth more than design, and the deadline is 18/12 | The submitted screenshots show a plain video room |
| 92 | In the dark theme the sea is always night; `?sea=` shows any time of day on demand | Claude | A day sky on a dark page glares, and judges may only see daytime | Dark theme users never see the sky change |
| 93 | The booking moment is a small card in the page, not a full-screen overlay: a boat splashes into the sea and Gió hops, once, about 1.2 s | Claude | Joyful without covering a button or making anyone wait | It can be missed by someone who has scrolled down |
| 94 | The shop is a reef: one card per item floating in the water, words always on the card; a price too high shows a greyed button and "Need N more points" | Claude | A place to visit, readable at every time of day | The server, not the button, still decides whether a purchase is allowed |
| 95 | Gió flies to and fro inside the sea strip and turns round at each end, instead of crossing and leaving it | Claude | She was out of sight for almost half of each loop | She passes in front of the boat and the sun at times |
| 96 | On a class card the animal sits in the bottom corner, beside the short lines | Claude | Beside the title it squeezed the words at desktop width | A very long tutor name wraps one word sooner |
| 97 | The loading picture uses two pale waves, the same at every time of day | Claude | The night sea colour looked like a dark stain on a light page | The one piece of sea that does not follow the clock |
| 98 | The class list and shop pictures in the competition documents are retaken with made-up people, in daytime, at the same pixel size | Claude, as the plan asked | The old pictures showed the screens before the sea | The room picture is not retaken; the room has no sea strip (row 99), so it still matches (retaken later, row 112) |
| 99 | No sea strip in the video room, before or after joining; this replaces the design file's wish for one there | Claude, after the final review | It pushed the microphone, camera and Leave buttons off the screen | The room has less of the sea until it gets its own design |
| 100 | No sea strip or shore around the home page at /about for signed-in people | Claude, after the final review | The home page has its own sea, so there were two | No Gió on that one page |
| 101 | Build with one helper and one reviewer per task, then a review of the whole change | Owner | Chose quality over speed and cost | Slower and costs more |
| 102 | All helpers run on the same model as the main session | Claude | No costlier model was asked for | Drawings could have been better |
| 103 | The login page and the FAQ keep the speech bubble mark; Gió is not added there | Claude | The task changed only empty, loading and not-found pages | Two places without the gull |
| 104 | The home page opens on one sea as wide as the window: words on the sky (the second title line has a coral wave under it instead of teal letters), greetings that pop when tapped, Gió and a boat on the water, the reef and sand below; stars at night | Claude, as the plan asked | It is the first screen every judge sees; teal letters cannot be read on the night sky | On phones the reef is below the first screen |
| 105 | The first screen's motion is CSS only, with no `motion` library; with reduced motion it is a still picture | Claude, as the plan asked | One setting stops everything | The greetings' entrance is a little simpler |
| 106 | Video room: chat and tutor controls beside the video from 1100 px wide, stacked below that; the plan said 1024 px. This is earlier than row 91 planned | Claude, after a review | At 1024 px the tutor's control bar does not fit the narrower video column | A 1024 px projector shows the stacked layout |
| 107 | In the room, things that would push the video controls off screen give way: pop-up notices take no clicks, a long class title is cut short, the greeting before joining goes when there is a note or a camera problem, and the tutor's chat box is small on a short wide screen | Claude, after reviews | Microphone, camera and Leave must stay on screen | A very long title can only be read in full with a mouse |
| 108 | Raised hands are listed first in the tutor's list; before, a mistake put them last | Claude, found while highlighting the row | The tutor has to see them with the least scrolling | A one-line change in the room rules, covered by a test |
| 109 | Publish the home first view alone (main at `e24514a`, 2026-12-15), after a class check and a backup; hold the video room work until a two-person call has been tried | Owner | The room is used live and has only been tried with made-up people on a local copy | The live room keeps the old layout until the call is tried |
| 110 | Hidden test browsers are always muted | Owner heard the fake microphone beeping; Claude changed the test scripts | Tests must not make noise on the owner's computer | None |
| 111 | A removed student no longer sees Raise hand, Mute sounds, the tutor's notes, the chat or the sea strip; only the message and the way back | Claude | None of them work for someone who is out of the class | They return when the page is reloaded after being let back in |
| 112 | The room picture in the competition documents is retaken with drawn cameras, showing the new side-by-side layout in an ordinary wide window (2160 x 1350 instead of the old 1920 x 2340) | Claude, as the plan asked | The old picture showed the old room; this replaces the last part of row 98 | The picture shows the room before it is published (row 109) |
| 113 | Extra space between the tutor's first row of buttons and the row below it | Claude, after the final review | End meeting has no confirmation and sat almost touching All mics off, so a slip would end the class | The tutor's list starts a little lower, and on short wide screens the tutor's chat box is 16 px shorter so that All mics off stays in view |
| 114 | Publish the video room (2026-12-15) before the two-person call, then try the call on the live site at once; this ends the hold in row 109 | Owner | The room picture in the submission shows the new room, and the deadline is 18/12 | A call problem would be live until Vercel Instant Rollback |
| 115 | End meeting asks "End the meeting for everyone?" first, with the browser's own dialog | Claude suggested, owner approved (2026-12-15) | One mis-click ended the class for everyone | The dialog looks plain and differs between browsers |
| 116 | Remove the coral wave under the second line of the home page title (replaces that part of row 104) | Owner | The owner does not want the line | The title has no accent colour |
| 117 | At night (dark theme, or 19:00-05:00 in Nha Trang), on the sea strip and the home page, Gió flies home to a nest on a rock and sleeps | Owner asked for a nest; Claude designed it, owner accepted | The night sea was only the day scene in dark colours | More drawing and motion to check |
| 118 | At night the sailing boat goes and fish leap in its place | Owner | The owner wants the night to feel alive | Eleven moving fish may distract on a booking page |
| 119 | On wide screens the home page Gió flies higher, at least 5 px above the highest front wave | Owner | She dipped into the water | The waves move, so the gap under her varies from about 5 to 30 px |
| 120 | A class can have a description, "About this class": optional, up to 1,000 characters, written by the tutor, shown on the class page before booking and not on the class cards | Owner asked; Claude designed it, owner approved (2026-12-15) | A topic of 120 characters does not say what a class will cover | A tutor can write anything there; only reports and admins catch it |
| 121 | Video room: on laptop screens ask for pictures 1.5 times the tile size instead of 1 (phones keep 2) | Owner, from Claude's three options | A two-person call on laptops looked soft | More download: a class of 7 with every camera on goes from about 2 GB to about 6 GB of the free 50 GB a month (estimate, not measured) |
| 122 | Cameras are sent at up to 540p, not 720p, and the 360p copy at 300 kbps, not 450 | Claude proposed, owner approved | Classes of 4 to 7 would use too much of the free download with decision 121 | A large tile is a little less crisp than 720p |
| 123 | A shared screen is sent at full size only; the built-in layout (screen large, cameras as small tiles beside it) stays | Owner asked for a sharp screen with small cameras; Claude found the layout already there | Slide text must be readable | A viewer on a weak connection may see it stall rather than turn soft |
| 124 | A still soft-water background (gradient that follows Nha Trang time, bubbles at the sides, waves at the bottom) on every page | Owner, from Claude's three options | The flat pale page looked too simple | Every screenshot in the competition documents changes |
| 125 | Room chat as speech bubbles: yours on the right, a coloured initial and time for others, a Tutor label, Gió saying hello when empty | Claude sketched it, owner approved | A block of bold names and text looked unfinished | Fewer messages fit in the tutor's small chat box |
| 126 | Hosting and editing a class shows the class page as students will see it, description included; the class page gets the language's sea animal too: sea animals to pick the language, A1-C2 or your own level, a slider for length, fish for seats | Owner asked; Claude designed it, owner approved | Six plain boxes looked dull, and tutors could not see the result | Levels and languages typed before are still shown, under "Other" |
| 127 | A finished class is a logbook: a header with the numbers, notes and folded chat on one side, one list of who came (with minutes and Block) on the other, and stars to tap for rating | Owner asked; Claude designed it, owner approved | Seven equal boxes in one long column, with names listed up to three times | Who sees what was rewritten in one new file, so each role needs a check |
| 128 | A finished class's numbers have our own drawings (life ring, talking bubbles, starfish, shell with a pearl), and tapping Gió there brings four reactions in turn | Owner asked; Claude designed them | Stock emoji looked generic, and Gió could not be played with | Gió reacts only on this page so far |
| 129 | On a finished class Gió flies by herself across her own part of the header, dives for a fish, and stops to answer a tap | Owner asked; Claude designed it, owner approved | The header had a lot of empty space and she stood still | Movement beside the title may distract |
| 130 | Opening a finished class shows three seconds of pearls dropping into a jar, one a point, once per tab; "on the way" before they are given, a good-luck note when there are none; no jar section on the page | Owner | Points were invisible on the class they came from, and a section took room for one number | Someone who looks away misses it; the jar stops filling at 25 pearls |
| 131 | Switching light and dark plays a 1.8-second sunset or sunrise over the page; the colours change behind it; no animation for reduced motion | Owner chose it from Claude's three ideas | A plain flip looked abrupt | Slower than a plain switch, each time |
| 132 | The room is grouped by what a control affects: sounds, lock and End meeting in a top bar; own devices under the video; a side card with Chat and People tabs, People holding the switches for everyone and one row per student, raised hands first. Removing a student now asks first | Owner asked for a clean, logical room; Claude designed it, owner approved | Controls were in three places, End meeting sat among them and the student list was below the fold | The tutor cannot see chat and students at once; a mark on the closed tab says when to look |
| 133 | Gió flies in the gap beside the class title in the room, and answers a tap | Owner: she could not be seen there | The sea strip is hidden in the room, so she showed only in an empty chat | Movement near the video may distract; she sits still for reduced motion |
| 134 | By day Gió has an island in the room's title row: sand, palm, umbrella, crab, starfish and water; the video is 40 px shorter for it | Owner asked | She had no place of her own in the room | Less height for the video by day |
| 135 | By night her place in the room is a lighthouse island: she sleeps by a lantern with z's; a tap wakes her, she mumbles and dozes off; a full moon, twinkling stars and leaping fish around her; the video is 40 px shorter in dark mode too | Owner, from Claude's ideas (lighthouse and night camp combined) | She had a place only by day | Less height for the video |
| 136 | The sign-in page shows Gió's shore beside the button (by day Nha Trang's hills, sun, clouds, fish and a busy beach; lighthouse by night) with a greeting, and three short lines about the app under it | Owner found it plain; Claude designed it, owner approved | The first page a visitor or judge sees had no character and said nothing about the app | More moving things on a page meant for one click |
| 137 | A refused class form (host or edit) shows its reason beside the button and keeps everything typed; the date box takes no year after 2099 | Owner: one wrong start time lost the whole form | The refusal reloaded the page with the error in its address, which built the form again, empty | Other forms still reload on a refusal |
| 138 | Her night fire is a slow campfire with sparks in place of the lantern, and her z's are large enough to see | Owner | The lantern looked still and the z's were tiny | Changes the room's night too |
| 139 | A finished class shows how long it really ran, has no sea strip, and gives Gió the room's beach and night camp in its header | Owner asked after seeing two Gió at once and a wrong time | The time shown was the booked length; the strip's sleeping bird sat above a flying one | A class ended before its start shows 0 minutes |
| 140 | Gió and her place come alive: the sky and her activity follow the hour in Nha Trang (dawn stretch, sunglasses by day, sunset watching, campfire sleep); her island grows at 10, 30, 60, 100 and 150 points earned (palm, umbrella, hut and crab, chest of pearls); a shooting star to wish on by night, a balloon and leaping fish by day; scenery leans and her eyes follow the pointer | Owner chose all four ideas | The scene was plain and showed nothing of the app | The sign-in page shows the full island to everyone; points feed the picture only on the finished-class page and in the room |
| 141 | By day Gió sits on the sand (tired at sunset) and at random moments (every 6 to 18 s) takes off for a trip out and back along a random lane; each trip is planned (`lib/flight.ts`) so its whole path stays clear of the sun, and if no lane is clear she stays put; reduced motion: she stays on the sand | Owner wanted her to fly at random to surprise people, but never over the sun; she also first stood in the water | A random trip planned on real positions, tested; 300 random plans never touch the sun | Flights are measured in the browser, so a tiny box (the room's header) may often have no clear lane and she then just sits |

## Open

- Reopening the callback address shows "Sign-in did not finish" although still signed in.
- Some rare Google errors show the "wrong account" or "cancelled" message.
- Tried 2026-12-13 on a local site: a real NTU student account signs in, and cancelling works.

## To do (listed 2026-12-14, owner will do these later)

Before inviting students:
- [ ] Make Google sign-in show TalkBuddyNTU, not the Supabase address: put the Google button on the site itself (test on a local copy first), verify the domain in Search Console, then apply for Google brand verification (row 62).
- [x] Set the minimums for a counted class back to 30 minutes and 3 students (rows 56-57). Done 2026-12-14.
- [ ] Run one full class online with other accounts: apply and approve a tutor, book, tutor controls, stay over 30 minutes, check points.
- [x] Undo the owner's test tutor approval (row 37). Done 2026-12-14, per the owner.
- [ ] Have a second owner (People, set to Owner), so the site is not locked to one account. Put off on 2026-12-14: to be arranged later with NTU IT.
- [ ] Ask the faculty or university whether it approves the site and the privacy page, and has its own data rules. Put off on 2026-12-14, owner will do it later.
- [ ] Compare the free plan limits of LiveKit, Supabase, Resend and Vercel with the expected number of classes; check Vercel's terms allow this use on the free plan. Limits checked 2026-12-14 (about 10 full classes a month, set by LiveKit minutes). Still open, put off the same day: ask Vercel whether a free university service counts as non-commercial; its pages do not say.

Later:
- [ ] A bigger improvement of the UI and UX (noted 2026-12-14, the owner's request). Include a public home page: visitors and Google now land on the sign-in form with a red "Please sign in".

Soon:
- [x] Try restoring a backup into an empty database. Done 2026-12-14 on a local database (row 61).
- [x] Copy the backups to a second, encrypted place now and then. Done 2026-12-14: automatic each week to iCloud Drive (row 64).
- [x] Add `talkbuddyntu.com` in Google Search Console and ask for indexing, so a Google search finds the site. Done 2026-12-14: domain verified, `/login` and `/privacy` requested; showing up in results is not yet checked.
- [x] Complete the billing address in Vercel, so the domain renewal does not fail. Done 2026-12-14, per the owner.

Confirmed 2026-12-14 by the owner: a Gmail account is refused. Not yet confirmed: a class-sized group signing in at once.
