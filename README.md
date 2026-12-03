# GitHub Tracker

A personal dashboard for the PRs you've authored and the issues assigned to you across the GitHub repos you choose, with private notes on each PR about where it stands and what's blocking it.

- **My PRs**: open PRs you authored, grouped by repo, with review, CI, draft and conflict status. Optionally also shows PRs closed in the last 30 days.
- **Notes**: a free-text note and an optional "Blocked on" line per PR. Notes autosave.
- **My Issues**: open issues assigned to you, for one tracked repo or all of them.

## How it works

It's a static Vue app with no backend. Your browser calls the GitHub GraphQL API directly with a personal access token. The token, your repo list and your notes are stored only in your browser's localStorage and never committed or sent anywhere except `api.github.com`.

Because notes live in one browser, use **Settings → Export JSON** to back them up or move them to another machine. `localhost` and the GitHub Pages site keep separate storage.

## Token

Create a **classic** token at <https://github.com/settings/tokens/new?scopes=repo,read:org&description=GitHub%20Tracker> with the `repo` and `read:org` scopes and an expiry date. If your org uses SAML SSO, click **Configure SSO → Authorize** next to the token. Then paste it into the app's Settings page.

## Development

```sh
yarn install
yarn dev             # http://localhost:5173
yarn build           # type-check + production build
yarn lint            # eslint --fix
```

## Deploying to GitHub Pages

1. Create a public repo (for example `gh-tracker`) on your personal account and push `main`.
2. In the repo, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`, which lints, builds and publishes to `https://<username>.github.io/<repo>/`.

The build uses a relative base path and hash routing (`/#/prs`), so it works under any repo name.

## Security notes

- All GitHub Pages sites on an account share the `https://<username>.github.io` origin, so any other Pages site you host there can read this app's localStorage. Don't host untrusted Pages sites on the same account, or give this app a custom domain.
- Production builds include a strict Content-Security-Policy: scripts only from the site itself, network calls only to `api.github.com`.
- Untick **Remember on this browser** to keep the token in sessionStorage only.
