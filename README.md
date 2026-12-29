# Number Guessing Game 2.0

A fast, responsive, zero-dependency **Number Guessing Game** built strictly with **HTML5, CSS3, and Vanilla JavaScript**. No frameworks, no build tools, and no backend required — ready to run locally or deploy straight to GitHub Pages.

## Live Demo

[Play Number Guessing Game](https://gitendavadra.github.io/number-guessing-game/)

## Features

### Game Modes
- **Easy:** 1–50, 10 attempts (1.0x score multiplier)
- **Medium:** 1–100, 7 attempts (1.5x score multiplier)
- **Hard:** 1–200, 5 attempts (2.25x score multiplier)
- **Expert:** 1–500, 7 attempts (2.6x score multiplier)
- **Custom:** Choose your own minimum (`0`–`9997`), maximum (up to `10000`), and attempts (`1`–`50`)
- **Daily Challenge:** Deterministic daily puzzle (1–150, 7 attempts) seeded by the current calendar date (`YYYY-MM-DD`) so every player gets the same secret number, with saved completion status and midnight countdown

### Gameplay & UX
- Visual **Range Tracker** that shrinks dynamically as you narrow down the secret number
- Strict input validation preventing empty, decimal, out-of-range, duplicate, and already-ruled-out guesses
- Full **Guess History** with direction arrows and proximity labels
- Three optional **Smart Hints** (`Odd or Even`, `Prime Check`, `Narrow Range`) with a transparent 15% bonus trade-off each
- Optional **Timed Challenge** modifier (`30s`, `60s`, or `90s`) with live countdown bar and +25% win bonus
- **Web Audio API** synthesized sound effects with persistent mute/unmute toggle
- Canvas **confetti celebration** on winning (automatically respects `prefers-reduced-motion`)
- **Dark & Light themes** with persisted preference
- Keyboard `Enter` submission and `Escape` modal dismissal
- **Share Score** via Web Share API with automatic clipboard fallback
- Accessible, mobile-first layout tested for phones, tablets, and desktops

### Scoring, Stats & Leaderboard
- Transparent score calculation combining difficulty multiplier, remaining attempts, speed bonus, timed bonus, and hint adjustments
- Persistent **LocalStorage** tracking for best score, total games, wins, losses, win rate, current/best streak, and per-mode performance
- **Personal Leaderboard** storing real local wins only, filterable by mode or Timed runs
- In-page confirmation modals for resetting statistics and clearing the leaderboard

## Technologies Used
- HTML5 (semantic markup)
- CSS3 (custom properties, responsive Grid & Flexbox, dual themes)
- Vanilla JavaScript (ES6+, LocalStorage, Web Audio API, Canvas API, Web Share API)
- GitHub Pages

## Project Structure

```text
number-guessing-game/
├── index.html
├── style.css
├── script.js
├── README.md
└── LICENSE
```

## Run Locally

1. Clone this repository:
   ```bash
   git clone https://github.com/gitendavadra/number-guessing-game.git
   ```
2. Open the project folder.
3. Double-click `index.html` to open it directly in any modern browser.
4. Start playing!

## Deploy to GitHub Pages

1. Push `index.html`, `style.css`, `script.js`, `README.md`, and `LICENSE` to the `main` branch of your GitHub repository.
2. Open your repository on GitHub and click **Settings**.
3. Select **Pages** in the left sidebar.
4. Under **Build and deployment → Source**, choose **Deploy from a branch**.
5. Select branch **`main`** and folder **`/ (root)`**, then click **Save**.
6. Wait 1–2 minutes and visit `https://<your-username>.github.io/number-guessing-game/`.

## Author

**Giten J. Davadra**
- GitHub: [@gitendavadra](https://github.com/gitendavadra)

## License

This project is licensed under the [MIT License](LICENSE).
