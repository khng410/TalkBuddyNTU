# Share a big win: design

Date: 2026-12-23. Status: **approved by the owner**, built on branch `share-wins`. Decisions 308-313.

## Why
Winners show off, and more NTU students find the site. The winner comes first: the site's address is small on the picture, and the page behind the link has the Join button.

## What it does
- **Share** on a new epic, legendary or mythic wheel win, the 7-tick challenge item and the 30-day gift.
- A dialog: the picture, **Show my name** and **Show my avatar** (both off at first), Share to an app, Facebook, X, Copy link, Save picture.
- A public page, `/win/<id>`, open without signing in and not listed by search engines.
- **Settings > Shared wins**: the same two switches and Delete for each link.

## Rules
- Only real wins: the server finds them in the activity log.
- Never public: email, points, user id. A blocked or deactivated person is hidden.
- `/api/photo` and `/api/item-picture` stay for signed-in people; the server draws those pictures into the finished one.
- No Facebook or X scripts, no points for sharing.

## Approaches
1. **Saved link (chosen by the owner).** A random address in a small table; can be changed and deleted.
2. Sealed link: the name signed into the address, nothing saved. Lost because it can never be taken back.
3. Plain link naming only the item (the first draft). Lost because the owner wants the winner to be able to show a name, and a name in a plain link can be faked.

## Left out
Sharing an old win from Profile, shop purchases, duplicates, a QR code, a preview picture for the rest of the site.

## To check after going live
Facebook's Sharing Debugger, an X post preview, and Instagram from a real iPhone and Android.
