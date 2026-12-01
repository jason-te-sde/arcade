# The Arcade

My CS5610 arcade, built with SvelteKit (Svelte 5). It has the mini crossword, 2048, and multiplayer Battleship (Project 3).

- Live site: https://jason-te-arcade.onrender.com
- Backend: https://github.com/jason-te-sde/jason-te-arcade-api (live at https://jason-te-arcade-api.onrender.com)
- Game logic package: [@jason-te-sde/arcade-core](https://www.npmjs.com/package/@jason-te-sde/arcade-core)

## How it works

```
Browser -> SvelteKit server -> jason-te-arcade-api (Hono) -> MongoDB
```

The browser only talks to this app. All API calls happen on the SvelteKit server (load functions, form actions and `+server.js` endpoints).

- `src/lib/server/api.js` has `API_URL` and an `api()` helper (server only)
- `src/hooks.server.js` adds the session cookie to API requests (`handleFetch`) and loads the logged-in user into `locals.user` (`handle`)
- The session id is kept in an HttpOnly, SameSite=Lax cookie

## Running locally

Start the API first, then:

```bash
npm install
npm run dev
```

`npm run build` and `node build` (or `npm run preview`) run the production build.

Environment variables: `API_URL` (default `http://localhost:3000`) and, in production, `ORIGIN` (the site's own URL).

## Routes

| Route | |
| --- | --- |
| `/` | home |
| `/crossword`, `/2048` | from Project 2 |
| `/games/battleship` | your games, games waiting for a player, finished games |
| `/games/battleship/[id]` | one game |
| `/games/battleship/[id]/shots` | POST endpoint used when firing |
| `/games/battleship/[id]/state` | GET endpoint used for polling (204 if nothing changed) |
| `/login`, `/register`, `/logout` | accounts |

## Battleship notes

- The enemy board is a grid of buttons. Arrow keys move around and Enter or Space fires.
- Miss, hit and sunk use different SVG icons (dot, X, X in a box), so they don't rely on colour.
- New shots are animated for both players.
- While it's the other player's turn the page checks for updates every 15 seconds.
- The frontend uses `isValidShot` and `isGameComplete` from arcade-core, but the API decides everything.

## Deploying (Render)

Web Service, Node, build `npm install && npm run build`, start `node build`. Environment: `API_URL`, `ORIGIN` and `NODE_VERSION=24`.
