
let target = null;
let attemptsLeft = 0;
let maxNumber = 100;
let gameOver = true;

const startBtn = document.getElementById("startBtn");
const guessBtn = document.getElementById("guessBtn");
const restartBtn = document.getElementById("restartBtn");
const guessInput = document.getElementById("guessInput");
const gameArea = document.getElementById("gameArea");
const message = document.getElementById("message");

async function startGame() {
    try {
        const response = await fetch("/start", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                difficulty: document.getElementById("difficulty").value
            })
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.error);

        target = data.target;
        attemptsLeft = data.max_attempts;
        maxNumber = data.max_number;
        gameOver = false;

        document.getElementById("attemptsLeft").textContent = attemptsLeft;
        document.getElementById("rangeText").textContent =
            `Enter a number between 1 and ${maxNumber}`;

        guessInput.value = "";
        guessInput.min = 1;
        guessInput.max = maxNumber;
        message.textContent = "Game started! Good luck! 🎮";

        gameArea.classList.remove("hidden");
        guessInput.focus();

    } catch (error) {
        message.textContent = "Unable to start game. Try again.";
    }
}

async function submitGuess() {
    if (gameOver) return;

    const guess = Number(guessInput.value);

    if (!Number.isInteger(guess) || guess < 1 || guess > maxNumber) {
        message.textContent = `Enter a number from 1 to ${maxNumber}.`;
        return;
    }

    try {
        const response = await fetch("/guess", {
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                target: target,
                guess: guess,
                attempts_left: attemptsLeft
            })
        });

        const data = await response.json();

        if (!response.ok) throw new Error(data.error);

        attemptsLeft = data.attempts_left;

        message.textContent = data.message;
        document.getElementById("attemptsLeft").textContent = attemptsLeft;

        if (data.result === "win" || data.result === "lose") {
            gameOver = true;
        }

        guessInput.value = "";
        if (!gameOver) guessInput.focus();

    } catch (error) {
        message.textContent = "Something went wrong. Try again.";
    }
}

startBtn.addEventListener("click", startGame);
guessBtn.addEventListener("click", submitGuess);
restartBtn.addEventListener("click", startGame);

guessInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") submitGuess();
});
