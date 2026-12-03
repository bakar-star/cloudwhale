# Cloud Whale dashboard (admin)

This is the updated copy of https://github.com/bakar-star/cloudwhale-dashboard, matching the current game.
To update the live dashboard, upload `index.html` (and `icons/`) from this folder to that repo.
Once this repo's `main` is published to GitHub Pages, the copy here is also served at
`https://bakar-star.github.io/cloudwhale/dashboard/`.

**Needs:** the rules in `../firebase/database.rules.json` published, plus `admins/<your uid>` = `true` in the Realtime Database.

**What it reads:**
- `users` (including the new meta progress `users/<uid>/x`)
- `presence` (now with `z` = the current world and `rk` = rank)
- `rooms`
- `weekly/<YYYY-Www>`

Admins can delete finished rooms.
