# Gate Pass Home (frontend)

Share an auto from the hostel to the railway station during winter break.
Plain HTML, CSS and JavaScript. No build tools are needed.

## Pages

| File | Page |
| --- | --- |
| `signin.html` | Sign in |
| `signup.html` | Create an account |
| `index.html` | Find your ride (trip form, pickup location, Santa scene) |
| `groups.html` | Matching groups, with a Join button |
| `nomatch.html` | No group found, create a new one |
| `joined.html` | Your group, live member list, trip card and countdown |

Scripts: `common.js` (shared code and accounts), `auth.js` (sign in and sign up forms),
`index.js`, `groups.js`, `joined.js`. Styles: `style.css`.

## Install as an app

The site is a Progressive Web App. On a phone, open it over https and choose
"Add to Home screen" (Android shows an Install app button). On a laptop, use the
install icon in the Chrome or Edge address bar. It opens full screen, loads fast
and shows an offline page when there is no internet.

Files: `manifest.webmanifest`, `sw.js` (service worker), `offline.html`, `icons/`.

## Run it

```
npm start        # then open http://localhost:5173/signin.html
npm run check    # syntax check of every script
npm run build    # copies the site into dist/ for hosting
```

Open it over `http://localhost` or `https`. Password hashing needs a secure page.

## Accounts

Sign in and sign up work without a server: accounts are saved in the browser
(`localStorage`), with each password salted and hashed (PBKDF2, SHA-256). This is
fine for a demo or a project defence, but it is not real security. For production,
move accounts to the backend (for example Cognito or your own Lambda) and keep
the same forms: only `auth` in `common.js` needs to change.

## Backend

The ride matching uses the API Gateway address set in `common.js` (`API`).
