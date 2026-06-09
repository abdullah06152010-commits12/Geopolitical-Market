# backend proxy server (python version, converted from server.js)
# the whole point of this file is to keep the api key on the server
# so it never shows up in the browser. the react app calls /api/ai and
# this server adds the secret key and forwards the request to openrouter.

import os
from datetime import datetime

import requests
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()  # load the .env file

app = Flask(__name__)
# allow the deployed frontend (on vercel) to call this backend from another
# domain. without this the browser blocks the request. "*" lets any site call
# it, which is fine for a student project (lock it down to the vercel url later).
CORS(app)

PORT = int(os.environ.get("PORT", 3001))
API_KEY = os.environ.get("OPENROUTER_API_KEY")

# you can list more than one model in .env separated by commas.
# the free models get rate limited a lot so we keep a few and if one
# is busy we just try the next one.
models_env = os.environ.get("OPENROUTER_MODEL", "z-ai/glm-4.5-air:free")
MODELS = [m.strip() for m in models_env.split(",") if m.strip()]


def call_model(model, prompt):
    # try one model and tell the caller what happened
    response = requests.post(
        "https://openrouter.ai/api/v1/chat/completions",
        headers={
            "Content-Type": "application/json",
            "Authorization": "Bearer " + API_KEY,
        },
        json={
            "model": model,
            "max_tokens": 1000,
            "messages": [{"role": "user", "content": prompt}],
        },
    )

    if response.ok:
        data = response.json()
        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError):
            content = "No response from AI"
        return {"ok": True, "content": content}

    print("OpenRouter error (" + model + "):", response.text)
    # 429 means too many requests, 503 means the provider is down.
    # both are worth retrying with a different model.
    busy = response.status_code == 429 or response.status_code == 503
    return {
        "ok": False,
        "status": response.status_code,
        "busy": busy,
        "error": "AI API returned " + str(response.status_code),
    }


# the main endpoint the frontend uses: send a prompt, get the ai answer back
@app.route("/api/ai", methods=["POST"])
def ai():
    body = request.get_json(silent=True) or {}
    prompt = body.get("prompt")

    if not API_KEY or API_KEY == "sk-or-your-api-key-here":
        return jsonify({"error": "Server is missing OPENROUTER_API_KEY. Add it to the .env file."}), 500
    if not prompt or not isinstance(prompt, str):
        return jsonify({"error": 'Request must include a "prompt" string.'}), 400

    last = None
    try:
        for model in MODELS:
            last = call_model(model, prompt)
            if last["ok"]:
                return jsonify({"content": last["content"]})
            if not last["busy"]:
                break  # real error (bad key etc) so stop, dont hide it
        # if we got here every model failed
        status = last["status"] if last else 502
        message = last["error"] if last else "All AI models are busy. Please try again in a moment."
        return jsonify({"error": message}), status
    except Exception as err:
        print("AI Error:", err)
        return jsonify({"error": "Could not connect to AI. " + str(err)}), 500


# market data proxy. the browser cant call yahoo directly (no CORS header),
# so the server grabs it and hands back clean json.
# symbol is a yahoo index symbol like ^GSPC, ^FTSE, ^N225, ^GDAXI, ^HSI
@app.route("/api/markets", methods=["GET"])
def markets():
    symbol = request.args.get("symbol", "").strip()
    if not symbol:
        return jsonify({"error": 'Missing "symbol" query parameter.'}), 400

    try:
        url = "https://query1.finance.yahoo.com/v8/finance/chart/" + symbol + "?interval=1mo&range=3y"
        r = requests.get(url, headers={"User-Agent": "Mozilla/5.0"})
        if not r.ok:
            return jsonify({"error": "Market source returned " + str(r.status_code)}), r.status_code

        d = r.json()
        chart = d.get("chart", {})
        results = chart.get("result")
        result = results[0] if results else None

        if not result or not result.get("timestamp"):
            return jsonify({"data": []})

        ts = result["timestamp"]
        quote = result.get("indicators", {}).get("quote", [])
        closes = quote[0].get("close", []) if quote else []

        data = []
        for i in range(len(ts)):
            close = closes[i] if i < len(closes) else None
            if close is None:
                continue
            date = datetime.utcfromtimestamp(ts[i]).strftime("%Y-%m-%d")
            data.append({"date": date, "close": close})

        return jsonify({"data": data})
    except Exception as err:
        print("Markets error:", err)
        return jsonify({"error": "Could not fetch market data. " + str(err)}), 500


if __name__ == "__main__":
    print("Backend proxy running on http://localhost:" + str(PORT))
    app.run(port=PORT)
