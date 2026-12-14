# Let back in, and a message after Block

**Why:** a tutor can remove a student by accident and had no way to undo it. Blocking gave no sign that it worked.

**Approaches:** a "Removed" list with a button (chosen: works any time while the class is open); a short-lived Undo (lost on reload); an "Are you sure?" prompt (cannot reverse a mistake).

**Behaviour:** "Removed" list in the room's tutor controls and on the meeting page. "Let back in" restores the seat with the class's current mic and camera setting. Refused if the class is over or full, the tutor blocked the student, or an admin blocked the account. No database change.

After "Block", the meeting page says who was blocked and links to the Tutoring page.

**Not included:** sounds and notifications for other events (to be designed).
