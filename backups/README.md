# Cloud Whale – repository backup (2026-12-03 09:11 UTC)

Snapshot of `bakar-star/cloudwhale` at commit `bba72e3` (main), full history: 53 commits, root `633b902`.

| File | What it is | Restore |
|---|---|---|
| `cloudwhale-history-20261203-091117.bundle` | Complete git history, all branches (git bundle) | `git clone cloudwhale-history-20261203-091117.bundle cloudwhale` |
| `cloudwhale-full-20261203-091117.tar.gz` | Entire repository folder incl. `.git` (credentials/config file excluded) | `mkdir cloudwhale && tar -xzf cloudwhale-full-20261203-091117.tar.gz -C cloudwhale` then `git remote add origin https://github.com/bakar-star/cloudwhale.git` |
| `cloudwhale-src-20261203-091117.zip` | Plain source files of the current commit (no history) | unzip and open `cloudwhale/index.html` via a web server |

Verify integrity: `sha256sum -c SHA256SUMS.txt`
