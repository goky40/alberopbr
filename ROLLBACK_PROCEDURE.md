# ROLLBACK PROCEDURE

## Git / Static Frontend Rollback
1. Baseline `main` commit prior to this corrective pass: `0330211`.
2. To revert the corrective commit(s) safely on `main` without rewriting shared history:
   ```bash
   git revert --no-commit <merge_or_commit_sha>..HEAD
   git commit -m "revert: restore baseline 0330211"
   git push origin main
   ```
3. Verify `googlefbcf61c5bfb2413b.html`, `status.json`, `index.html`, `assets/css/rsi.min.css`, and `core.min.js` are restored cleanly.

## Cloudflare Worker & Staging D1 Rollback
1. Production Cloudflare Worker (`alberopbr`) was NOT automatically redeployed by local file edits; previous production deployment remains active until explicit `wrangler deploy`.
2. If staging (`alberopbr-staging`) was deployed, revert to prior Worker version via Cloudflare Dashboard -> Deployments -> Rollback, and inspect `migrations/0001_rsi_v13_relational_schema.sql` vs `0002_rsi_v14_google_gmail_telegram.sql` before modifying database tables.
3. Temporary emergency maintenance pause: set `maintenance: true` and `ai_enabled: false` in `status.json`.
