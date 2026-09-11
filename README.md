# Face Expression Detector

A browser-based face expression detector. It uses your webcam to detect faces in real time, classifies the expression (happy, sad, angry, fearful, disgusted, surprised, neutral), and rains matching emojis down the screen.

## Modes

- **Solo** — a target expression appears, and you race the clock to pull it off. Best times are kept in a local leaderboard.
- **Duel** — two people, one webcam. Players are assigned by position, so P1 is the face on the left and P2 the face on the right. Each round reveals the same target expression to both; whoever holds it first takes the round, and first to two rounds wins the duel. Both faces have to stay in frame for a round to run.

**Live demo:** https://arlian.github.io/detect-face-expression/

## How it works

- Face detection and expression classification run entirely in the browser using [face-api.js](https://github.com/justadudewhohacks/face-api.js).
- No backend, no build step — plain HTML/CSS/JS.
- Camera access requires HTTPS (or localhost), which GitHub Pages provides.

## Run locally

```sh
./run.sh
```

This starts a local server at http://localhost:9999.
