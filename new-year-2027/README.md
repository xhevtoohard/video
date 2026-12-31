# Viti i Ri 2027

Three vertical films, 1080 x 1920, 30 fps. Each is a web page whose picture is a pure function of time.

| Film | Idea | Sound |
|---|---|---|
| `consulting/` Rafuna Consulting | Loose digits fall into the ledger, the year is totalled, the last digit turns 6 to 7 | `shared/score.py consulting` |
| `seo/` Rafuna SEO | The firm's model city: the tower's windows count down and spell 2027, the logo pins are the fireworks | none; script in `out/rafuna-seo-voice-script.md` |
| `cardio/` Dr. Agron Qerimi | A stent opens an artery on the countdown, then becomes the 0 in 2027 | `shared/score.py cardio` |

    npm install
    node shared/render.mjs <film> out.mp4 [--scale .5] [--workers 3]
    python3 shared/score.py <consulting|cardio>      # needs fluidsynth, mido, scipy

`seo/frames/` is not in git: it is the 481 vertical frames of the film on the Rafuna SEO site, unpacked from `public/film/t/*.bin` in the rafunaseo repository.
