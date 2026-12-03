# Firebase setup for Cloud Whale

The game uses the Realtime Database of the `cloud-whale` project (europe-west1).
The files here are the source of truth for the server side. They do nothing until you publish them.

## 1. Publish the security rules (required for leaderboards and synced meta progress)

1. Open the Firebase console → **cloud-whale** → **Realtime Database** → **Rules**.
2. Replace everything with the contents of `database.rules.json`.
3. Click **Publish**.

What these rules add on top of the old ones:

| Path | Purpose |
|------|---------|
| `users/<uid>/x` | Meta progress: daily-gift streak (`d`), missions and rank (`m`), hats (`h`, `hat`), trails (`tr`, `trail`), vibration setting (`vib`), friends (`fr`) and weekly best (`wk`). |
| `scores/<uid>` | All-time leaderboard `{n,b,t}`. `n` must be the player's username and `b` can't be higher than their saved best. |
| `weekly/<YYYY-Www>/<uid>` | This week's leaderboard, same shape. |
| `claimed/<uid>` | One username claim per account (written together with `usernames/<name>`). |
| `presence/<uid>` | Live heartbeat for the dashboard. Now also carries `z` (current world: s/p/g/c/u) and `rk` (rank). |
| `users`, `presence`, `rooms` | Readable by admins (the dashboard). Admins can also delete finished rooms. |

If the rules aren't published, the game still works: coins, best, skins and boosts save as before. Meta progress stays on the device, and the leaderboard screen shows a note about the rules.

## 2. Upload the shop catalogue (required for boost/skin purchases)

The rules check every purchase against `/catalog`. In the console, go to **Realtime Database → Data**, open the ⋮ menu → **Import JSON** at the `catalog` node, and choose `catalog.json`.
It lists all 32 boosts and 16 whales with their prices. Re-import it whenever prices change in `index.html`.

## 3. Admins (optional)

`admins.example.json` shows the shape of `/admins`. Put your own uid in place of `PUT_YOUR_UID_HERE` and import it at `/admins`.
