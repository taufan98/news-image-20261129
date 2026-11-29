# news-image-20261129

[![make.fun · news-image-20261129](https://make.fun/badge/news-image-20261129.svg)](https://make.fun/bounty/news-image-20261129?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261129)

One image summing up the world news of **Sunday 29 November 2026**, built for the make.fun competition [news-image-20261129](https://make.fun/bounty/news-image-20261129) ("Sum up 29 November's world news in one image").

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The image

A newspaper front page for **Sunday 29 November 2026**, drawn entirely by `main.ts` (Node 22, standard library only — a 5x7 bitmap font and a hand-written PNG encoder, no shipped image, no network):

1. **KMT wins Taiwan locals** — opposition takes 11 of 22 mayor and county posts; the nuclear referendum passes with 62% voting yes.
2. **Spain votes in snap poll** — 38.7m eligible, 350 Congress seats at stake, polls 09:00–20:00.
3. **Netanyahu's unity bid** — PM offers ex-military chief Eisenkot first turn as premier in a rotation deal; talks due today.
4. **Missiles intercepted** — Houthis claim strikes on Riyadh airport and energy sites; Saudi say intercepted.
5. **Quake rattles California** — 5.0 tremor off the coast, felt across Los Angeles; smoke seen at Chevron El Segundo refinery.
6. **Spain reach Davis Cup final** — Spain beat Britain 2-0 in Bologna; Alcaraz powers the hosts into the final.

The program is deterministic: two runs write byte-identical PNGs.
