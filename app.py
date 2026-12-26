
import os
import secrets

from flask import Flask, render_template, request, jsonify, session

app = Flask(__name__)

app.secret_key = os.environ.get("SECRET_KEY", "development-only-change-this")

app.config.update(
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_SECURE=os.environ.get("FLASK_ENV") == "production"
)

DIFFICULTY = {
    "easy": {"max": 50, "attempts": 10},
    "medium": {"max": 100, "attempts": 7},
    "hard": {"max": 200, "attempts": 5}
}

# Temporary server-side game storage
games = {}


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/start", methods=["POST"])
def start_game():
    data = request.get_json(silent=True) or {}
    level = data.get("difficulty", "medium")

    if level not in DIFFICULTY:
        return jsonify({"error": "Invalid difficulty"}), 400

    settings = DIFFICULTY[level]

    game_id = secrets.token_urlsafe(24)

    games[game_id] = {
        "target": secrets.randbelow(settings["max"]) + 1,
        "attempts_left": settings["attempts"],
        "max_number": settings["max"],
        "over": False
    }

    session["game_id"] = game_id

    return jsonify({
        "message": "Game started!",
        "max_number": settings["max"],
        "max_attempts": settings["attempts"],
        "attempts_left": settings["attempts"],
        "difficulty": level
    })


@app.route("/guess", methods=["POST"])
def guess_number():
    data = request.get_json(silent=True) or {}
    guess = data.get("guess")

    if type(guess) is not int:
        return jsonify({"error": "Enter a valid whole number"}), 400

    game_id = session.get("game_id")
    game = games.get(game_id)

    if not game:
        return jsonify({"error": "Please start a new game"}), 400

    if game["over"]:
        return jsonify({"error": "Game already finished"}), 400

    if not 1 <= guess <= game["max_number"]:
        return jsonify({"error": "Number out of range"}), 400

    game["attempts_left"] -= 1

    if guess == game["target"]:
        game["over"] = True

        return jsonify({
            "result": "win",
            "message": "Congratulations! Correct guess! 🎯",
            "attempts_left": game["attempts_left"]
        })

    if game["attempts_left"] == 0:
        game["over"] = True

        return jsonify({
            "result": "lose",
            "message": f"Game over! The number was {game['target']}.",
            "attempts_left": 0
        })

    hint = "Too Low! 🔽" if guess < game["target"] else "Too High! 🔼"

    return jsonify({
        "result": "continue",
        "message": hint,
        "attempts_left": game["attempts_left"]
    })


if __name__ == "__main__":
    app.run(debug=True)
