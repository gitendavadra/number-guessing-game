# 🎯 Number Guessing Game

A modern, responsive, and feature-rich **Number Guessing Game** built entirely with **HTML5, CSS3, and Vanilla JavaScript**.

Test your intuition, challenge yourself across multiple difficulty levels, unlock smart hints, beat the clock, and compete for your personal high scores!

🚀 **No frameworks. No dependencies. No build tools. No backend.** Just pure web technologies, ready to run locally or deploy directly to GitHub Pages.

<p align="center">
  <a href="https://gitendavadra.github.io/number-guessing-game/">
    <strong>🎮 PLAY THE GAME</strong>
  </a>
</p>

---

## 🌐 Live Demo

**Play Now:** https://gitendavadra.github.io/number-guessing-game/

**GitHub Repository:** https://github.com/gitendavadra/number-guessing-gamehere

---

## ✨ Features

### 🎮 Multiple Game Modes

Choose your preferred difficulty and put your guessing skills to the test.

| Mode | Number Range | Attempts | Score Multiplier |
|:---|:---:|:---:|:---:|
| 🟢 Easy | 1–50 | 10 | 1.0x |
| 🔵 Medium | 1–100 | 7 | 1.5x |
| 🟠 Hard | 1–200 | 5 | 2.25x |
| 🔴 Expert | 1–500 | 7 | 2.6x |
| ⚙️ Custom | 0–10,000 | 1–50 | Configurable |
| 📅 Daily Challenge | 1–150 | 7 | Daily puzzle |

**Custom Mode**
- Set your own minimum number.
- Choose a maximum number up to 10,000.
- Configure between 1 and 50 attempts.
- Create a personalized challenge.

**Daily Challenge**
- A deterministic daily puzzle based on the current calendar date (`YYYY-MM-DD`).
- Everyone gets the same secret number for the same date.
- Completion status is saved locally.
- Includes a countdown to the next daily challenge.

### 🧠 Smart Gameplay & Hints

- **Dynamic Range Tracker:** Watch the possible number range shrink as you make guesses.
- **Guess History:** Review previous guesses with directional indicators and proximity labels.
- **Strict Input Validation:** Prevents empty, decimal, duplicate, out-of-range, and already-eliminated guesses.
- **Keyboard Support:** Press `Enter` to submit a guess and `Escape` to dismiss modals.

**Three Optional Smart Hints**

| Hint | Description |
|:---|:---|
| Odd or Even | Reveals whether the secret number is odd or even. |
| Prime Check | Tells you whether the secret number is prime. |
| Narrow Range | Provides a smaller range containing the secret number. |

Each hint applies a transparent **15% score trade-off**.

### ⏱️ Timed Challenge

Add an extra layer of excitement with optional timed gameplay.

- Choose between 30, 60, or 90 seconds.
- Live countdown timer.
- Visual countdown progress bar.
- Earn an additional **25% winning bonus**.

### 🎨 Interactive User Experience

- Responsive, mobile-first interface.
- Dark and Light themes.
- Persistent theme preferences.
- Web Audio API-powered synthesized sound effects.
- Persistent mute/unmute settings.
- Canvas-based confetti celebration.
- Automatically respects `prefers-reduced-motion`.
- Web Share API integration with clipboard fallback.
- Accessible semantic HTML and keyboard interactions.

### 🏆 Scoring, Statistics & Leaderboard

Track your progress and challenge your previous records.

**Personal Statistics**
- Best score.
- Total games played.
- Total wins and losses.
- Win percentage.
- Current winning streak.
- Best winning streak.
- Per-mode performance.

**Personal Leaderboard**
- Stores genuine local winning scores.
- Filter scores by game mode.
- Filter timed challenges.
- Keeps records using browser LocalStorage.

**Data Management**
- Confirmation modal before resetting statistics.
- Confirmation modal before clearing leaderboard.
- Persistent local game records.

---

## 🧮 Scoring System

The scoring system rewards accuracy, difficulty, and efficient gameplay.

Your score considers:

- Selected difficulty multiplier.
- Remaining attempts.
- Speed bonus.
- Timed challenge bonus.
- Smart hint penalties.

**Score modifiers**

| Modifier | Effect |
|:---|:---|
| Difficulty | 1.0x–2.6x |
| Smart Hint | 15% trade-off per hint |
| Timed Challenge | +25% winning bonus |
| Remaining Attempts | Rewards efficient guessing |
| Speed | Additional speed-based reward |

*The final score is calculated dynamically using the game's scoring formula.*

---

## 🛠️ Technologies Used

This project is built using standard web technologies without external dependencies.

| Technology | Purpose |
|:---|:---|
| HTML5 | Semantic structure and accessible markup |
| CSS3 | Responsive styling, animations, Grid, Flexbox, and themes |
| Vanilla JavaScript | Game logic and interactive functionality |
| LocalStorage API | Persistent statistics, settings, and leaderboard |
| Web Audio API | Synthesized sound effects |
| Canvas API | Confetti animations |
| Web Share API | Sharing game scores |
| GitHub Pages | Free static website hosting |

---

## 📂 Project Structure

```text
number-guessing-game/
│
├── index.html      # Main HTML structure
├── style.css       # Styling, themes, and responsive layout
├── script.js       # Game logic and functionality
├── README.md       # Project documentation
└── LICENSE         # MIT License
```

---

## 🚀 Getting Started

You can run the game locally in just a few steps.

### Prerequisites

- A modern web browser.
- Git (optional, for cloning the repository).

No Node.js, npm, installation, or build process is required.

### 1. Clone the Repository

```bash
git clone https://github.com/gitendavadra/number-guessing-gamehere.git
```

### 2. Navigate to the Project

```bash
cd number-guessing-gamehere
```

### 3. Launch the Game

Open `index.html` directly in your preferred browser.

Alternatively, use the VS Code Live Server extension for local development.

### 4. Start Playing!

Select a difficulty, make your first guess, and try to discover the secret number!

---

## 🌍 Deploy to GitHub Pages

You can host this project for free using GitHub Pages.

### Step 1: Open Your Repository

Visit:

https://github.com/gitendavadra/number-guessing-gamehere

### Step 2: Open Repository Settings

1. Click **Settings**.
2. Select **Pages** from the sidebar.

### Step 3: Configure Deployment

Under **Build and deployment**:

- Source: `Deploy from a branch`
- Branch: `main`
- Folder: `/ (root)`

Click **Save**.

### Step 4: Access Your Live Website

Wait for GitHub Pages to complete deployment.

Your game will be available at:

https://gitendavadra.github.io/number-guessing-game/

---

## 💾 Data Storage & Privacy

This game uses the browser's **LocalStorage API** to save:

- Game statistics.
- Best scores.
- Winning streaks.
- Personal leaderboard records.
- Theme preferences.
- Sound preferences.
- Daily challenge completion status.

All saved game information stays in the browser's local storage.

**No backend, account registration, or external database is required.**

Clearing browser storage or switching browsers/devices may remove or reset locally saved progress.

---

## 📱 Responsive Design

The interface is designed to provide a smooth experience across:

- 📱 Smartphones
- 📲 Tablets
- 💻 Laptops
- 🖥️ Desktop computers

The layout adapts to different screen sizes using modern CSS Grid, Flexbox, and responsive styling.

---

## 👨‍💻 Author

**Giten J. Davadra**

- GitHub: [@gitendavadra](https://github.com/gitendavadra)
- Repository: [Number Guessing Game](https://github.com/gitendavadra/number-guessing-gamehere)

If you find this project useful or enjoyable, consider giving the repository a ⭐ **Star** on GitHub!

---

## 📄 License

This project is licensed under the **MIT License**.

You are free to use, modify, and distribute this project according to the terms of the license.

See the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Made with ❤️ using HTML, CSS & Vanilla JavaScript
  <br><br>
  <strong>🎯 Think Smart. Guess Right. Beat Your Best!</strong>
</p>
