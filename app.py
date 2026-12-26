
from flask import Flask, render_template, request, jsonify
import random

app = Flask(__name__)

# Game settings
DIFFICULTY = {
    "easy": {"max": 50, "attempts": 10},
    "medium": {"max": 100, "attempts": 7},
    "hard": {"max": 200, "attempts": 5}
}

@app.route("/")
def home():
    return render_template("index.html")


@app.route("/start", methods=["POST"])
def start_game():
    data = request.get_json() or {}
    level = data.get("difficulty", "medium").lower()

    if level not in DIFFICULTY:
        return jsonify({"error": "Invalid difficulty"}), 400

    settings = DIFFICULTY[level]

    return jsonify({
        "message": "Game started!",
        "max_number": settings["max"],
        "max_attempts": settings["attempts"],
        "attempts_left": settings["attempts"],
        "difficulty": level,
        "game_id": random.randint(100000, 999999),
        "target": random.randint(1, settings["max"])
    })


@app.route("/guess", methods=["POST"])
def guess_number():
    data = request.get_json() or {}

    target = data.get("target")
    guess = data.get("guess")
    attempts_left = data.get("attempts_left")

    if not all(type(x) is int for x in (target, guess, attempts_left)):
        return jsonify({"error": "Invalid input"}), 400

    if not (1 <= target <= 200 and 1 <= guess <= 200):
        return jsonify({"error": "Number out of range"}), 400

    if attempts_left <= 0:
        return jsonify({"error": "No attempts left"}), 400

    attempts_left -= 1

    if guess == target:
        return jsonify({
            "result": "win",
            "message": "Congratulations! Correct guess!",
            "attempts_left": attempts_left
        })

    if attempts_left == 0:
        return jsonify({
            "result": "lose",
            "message": f"Game over! The number was {target}.",
            "attempts_left": 0
        })

    hint = "Too Low!" if guess < target else "Too High!"

    return jsonify({
        "result": "continue",
        "message": hint,
        "attempts_left": attempts_left
    })


if __name__ == "__main__":
    app.run(debug=True)
