
const difficultySettings = {
    easy: { max: 50, attempts: 10 },
    medium: { max: 100, attempts: 7 },
    hard: { max: 200, attempts: 5 }
};

let secretNumber = 0;
let attemptsLeft = 0;
let maxNumber = 100;
let gameActive = false;

const difficulty = document.getElementById("difficulty");
const startBtn = document.getElementById("startBtn");
const guessBtn = document.getElementById("guessBtn");
const restartBtn = document.getElementById("restartBtn");
const guessInput = document.getElementById("guessInput");
const gameArea = document.getElementById("gameArea");
const message = document.getElementById("message");

function startGame() {
    const level = difficulty.value;
    const settings = difficultySettings[level];

    maxNumber = settings.max;
    attemptsLeft = settings.attempts;

    secretNumber = Math.floor(Math.random() * maxNumber) + 1;

    gameActive = true;

    guessInput.value = "";
    guessInput.min = 1;
    guessInput.max = maxNumber;

    document.getElementById("attemptsLeft").textContent =
        attemptsLeft;

    document.getElementById("rangeValue").textContent =
        `1–${maxNumber}`;

    message.textContent = "Good luck! 🍀";

    gameArea.classList.remove("hidden");

    guessInput.focus();
}

function submitGuess() {
    if (!gameActive) return;

    const guess = Number(guessInput.value);

    if (
        guessInput.value.trim() === "" ||
        !Number.isInteger(guess) ||
        guess < 1 ||
        guess > maxNumber
    ) {
        message.textContent =
            `Enter a number between 1 and ${maxNumber}.`;
        return;
    }

    attemptsLeft--;

    document.getElementById("attemptsLeft").textContent =
        attemptsLeft;

    if (guess === secretNumber) {
        message.textContent =
            `🎉 Correct! You won in ${
                difficultySettings[difficulty.value].attempts -
                attemptsLeft
            } attempts!`;

        gameActive = false;
    } else if (attemptsLeft === 0) {
        message.textContent =
            `Game Over! The number was ${secretNumber}.`;

        gameActive = false;
    } else if (guess < secretNumber) {
        message.textContent = "Too Low! Try a higher number 🔼";
    } else {
        message.textContent = "Too High! Try a lower number 🔽";
    }

    guessInput.value = "";

    if (gameActive) {
        guessInput.focus();
    }
}

startBtn.addEventListener("click", startGame);
guessBtn.addEventListener("click", submitGuess);
restartBtn.addEventListener("click", startGame);

guessInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        submitGuess();
    }
});
