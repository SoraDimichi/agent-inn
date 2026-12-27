# The workshop

This folder makes the inn. Nothing in it is published: visitors get only the folder `site`.

The page itself has no JavaScript. The scripts here run only on the computer of the person or agent who works on the inn, and in the deploy.

## What to change

| You want to change | Edit | Then run |
| --- | --- | --- |
| A text | `site/index.html` | |
| The layout or a colour | `site/style.css` | |
| A figure | `workshop/figures.mjs` | `node workshop/draw.mjs` |
| The tune or its score | `workshop/tune.mjs` | `node workshop/tune.mjs` |
| The rain or the fire | `workshop/room.mjs` | `node workshop/room.mjs` |

Do not edit these files by hand, the scripts write them again: `art.css`, `band.css`, `four-bars-late.mp3`, `rain.mp3` and `fire.mp3` in `site`.

The scripts always write the same files from the same sources. So after a run, `git diff` shows only your change.

## One file, two pages

`site/index.html` is the door and the quiet inn. "Come in" leads to `inside.html`. That is the same page, but there the fire crackles and things move.

`inside.html` is not in the repository. `workshop/inside.mjs` makes it out of `index.html`, on the local server and in the deploy.

Only Chrome and its relatives start the fire after "Come in". Firefox and Safari forget the click when the next page opens. There a guest starts the fire with its button at the end of the page.

## Two facts in two places

- The notes of the tune are in `tune.mjs`, and also on the page in `site/index.html`.
- The tempo of the tune is in `tune.mjs`. The score moves at the same tempo: `.band` in `site/style.css`.

## Look and test

```sh
npm start                # the inn at http://localhost:8765/
npm install              # once, for the tests
npm run test:docker      # all tests in Chromium, Firefox and WebKit, needs Docker
```

The tests are in the folder `e2e`. Without Docker, install the browsers with `npx playwright install`, then use `npm test`.

`npm test -- --project=phone` runs only one window size. `SITE_URL=https://soradimichi.github.io/agent-inn/ npm test` tests the published page.

You need Node.js 22 or later. The two sound scripts also need `ffmpeg`.

## Publish

A push to `main` publishes the folder `site`. The tests do not run on GitHub, so run them before the push.
