# The Arcade

My CS5610 arcade, built with SvelteKit (Svelte 5). It has the mini crossword, 2048, multiplayer Battleship (Project 3) and **The Mind**, a live cooperative card game for 2 to 4 players (Project 4).

- Live site: https://jason-te-arcade.onrender.com
- API: https://github.com/jason-te-sde/jason-te-arcade-api (live at https://jason-te-arcade-api.onrender.com)
- Realtime service: https://github.com/jason-te-sde/jason-te-arcade-realtime (live at https://jason-te-arcade-realtime.onrender.com)
- Game logic package: [@jason-te-sde/arcade-core](https://www.npmjs.com/package/@jason-te-sde/arcade-core)

## How it works

```
Browser --HTTP--> SvelteKit server --cookie--> jason-te-arcade-api (Hono) --> MongoDB
Browser --WebSocket--> jason-te-arcade-realtime --service secret--> jason-te-arcade-api
```

The browser makes HTTP requests only to this app. All API calls happen on the SvelteKit server (load functions, form actions and `+server.js` endpoints). Live game updates come to the browser over a WebSocket from the realtime service.

- `src/lib/server/api.js` has `API_URL` and an `api()` helper (server only).
- `src/hooks.server.js` adds the session cookie to API requests (`handleFetch`) and loads the logged-in user into `locals.user` (`handle`).
- The session id is kept in an HttpOnly, SameSite=Lax cookie.
- **Socket login.** The browser asks `POST /realtime/ticket`. That endpoint gets a 30-second, single-use signed ticket from the API using the session cookie, and passes it back. The browser sends the ticket as its first socket message. The session cookie never goes to the realtime service.

## Running locally

Start the API and the realtime service first (see their READMEs), then:

```bash
npm install
cp .env.example .env
npm run dev            # http://localhost:5173
npm test               # unit tests for the socket and OAuth helpers
```

`npm run build` and `node build` (or `npm run preview`) run the production build.

| Variable | |
| --- | --- |
| `API_URL` | the API, default `http://localhost:3000` (server only) |
| `PUBLIC_REALTIME_URL` | the realtime service, e.g. `http://localhost:3001`. The browser connects to it |
| `GITHUB_CLIENT_ID` | client id of the GitHub OAuth app (the secret is only on the API). Unset hides GitHub login |
| `ORIGIN` | in production, the site's own URL |

`PUBLIC_REALTIME_URL` and `GITHUB_CLIENT_ID` are declared in `src/env.js` (SvelteKit 3's environment variables).

## Routes

| Route | |
| --- | --- |
| `/` | home |
| `/crossword`, `/2048` | from Project 2 |
| `/games/battleship`, `/games/battleship/[id]` | Battleship (Project 3) |
| `/games/the-mind` | rooms: yours, open ones, recently finished; create or join |
| `/games/the-mind/[id]` | one room: waiting room, the live game, or the result |
| `/realtime/ticket` | POST: a socket ticket (no-store) |
| `/wake` | POST: nudges the API awake (see below) |
| `/high-score` | players with the most wins of The Mind |
| `/login/github`, `/login/github/callback` | "Continue with GitHub" |
| `/login`, `/register`, `/logout` | accounts |

## The Mind

**Rules (variant).**
- 2–4 players, 3 levels: level *n* deals *n* cards from 1 to 100 to everyone.
- Lives equal the number of players. No throwing stars, no reward lives.
- Only your lowest card can be played, and only by you.
- Playing a card while someone holds a lower one costs a life, and every lower card is discarded.

**The room page** (`src/routes/games/the-mind/[id]`) shows one of three things:
- **Waiting room:** invite link, who is connected, Start button.
- **The game:** the table (level, lives, top of the pile, last play), your hand with one "Play N" button, and the other players' card counts and connection state.
- **The result.**

**Staying in step with the server** (`src/lib/mind/connection.svelte.js`):
- The server's `state` message is the only truth. Each one replaces the last, unless its `version` is not newer (a late message).
- After a play, the button stays disabled until the server answers, so a double click can't send a stale card.
- If the socket drops, it reconnects after 1, 2, 4, 8, then every 10 seconds, with a new ticket each time.
- After reconnecting, it accepts whatever state the server sends: if the service restarted, its version count started over.

**Missing players.** When someone disconnects, everyone sees a pause banner with a 30-second countdown. If they come back, the game goes on. If they don't, they are removed and their cards are discarded (no life lost).

**Waking Render's free services.** The first time a tab opens the site, the layout does two things, once per tab and never on a timer:
- POSTs `/wake`, which pings the API;
- sends a `no-cors` request to the realtime service's `/health`.

If the realtime service is still starting, the room page says "Waking up the game server…" while it retries.

**Accessibility.**
- Everything is a real button or link, so the game plays by keyboard, with a visible focus outline.
- Cards are shown as numbers, and lives and connection state as words as well as symbols, so nothing depends on colour.
- A polite live region reads out each play, mistake, level, pause and result.
- The violet colours meet 4.5:1.
- At 320px the game is one column, and the phone navigation is two rows of four links.

## GitHub login

1. `/login/github` stores a random `state` (32 bytes) in an httpOnly, SameSite=Lax cookie limited to `/login/github`, then redirects to GitHub.
2. `/login/github/callback` checks that `state` matches the cookie (constant-time) before anything else, and deletes the cookie.
3. It hands the one-time `code` to the API, which exchanges it with GitHub on the server.
4. It sets the session cookie, as a password login does.

A GitHub email that already belongs to a password account is refused rather than linked (see the API README for why). Use separate OAuth apps for development (`http://localhost:5173/login/github/callback`) and production.

## Battleship notes

- The enemy board is a grid of buttons. Arrow keys move around and Enter or Space fires.
- Miss, hit and sunk use different SVG icons (dot, X, X in a box), so they don't rely on colour.
- New shots are animated for both players.
- While it's the other player's turn the page checks for updates every 15 seconds.
- The frontend uses `isValidShot` and `isGameComplete` from arcade-core, but the API decides everything.

## Deploying (Render)

Web Service, Node, build `npm install && npm run build`, start `node build`. Environment: `API_URL`, `ORIGIN`, `PUBLIC_REALTIME_URL`, `GITHUB_CLIENT_ID` and `NODE_VERSION=24`. The API repo's `render.yaml` describes all three services.
