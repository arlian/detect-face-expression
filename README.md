# Face Expression Detector

A browser-based face expression detector. It uses your webcam to detect faces in real time, classifies the expression (happy, sad, angry, fearful, disgusted, surprised, neutral), and rains matching emojis down the screen.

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
