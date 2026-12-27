# The workshop

This folder makes the inn. Nothing in it is published: visitors get only the folder `site`.

The page itself has no JavaScript. The scripts here run only on the computer of the person or agent who works on the inn.

## What to change

| You want to change | Edit | Then run |
| --- | --- | --- |
| A text | `site/index.html` | |
| The layout or a colour | `site/style.css` | |
| A figure | `workshop/figures.py` | `python3 workshop/draw.py` |
| The tune or its score | `workshop/tune.mjs` | `node workshop/tune.mjs` |
| The rain or the fire | `workshop/room.mjs` | `node workshop/room.mjs` |

Do not edit these files by hand, the scripts write them again: `art.css`, `band.css`, `four-bars-late.mp3`, `rain.mp3` and `fire.mp3` in `site`.

The scripts always write the same files from the same sources. So after a run, `git diff` shows only your change.

## Three facts in two places

- The notes of the tune are in `tune.mjs`, and also on the page in `site/index.html`.
- The tempo of the tune is in `tune.mjs`. The score moves at the same tempo: `.band` in `site/style.css`.
- The round play button is in `site/style.css` (`.sound audio`) and in `site/fire.css`, because the fire has a page of its own.

## Look and test

```sh
python3 -m http.server 8765 --directory site   # then open http://localhost:8765/
node workshop/check.mjs                        # tests the files in the folder site
```

The test needs [Playwright](https://playwright.dev) with its Chromium. The first lines of `check.mjs` explain the options.

You need Python 3.9 and Node.js 22 or later. The two sound scripts also need `ffmpeg`.

## Publish

A push to `main` publishes the folder `site`. The tests do not run on GitHub, so run them before the push.
