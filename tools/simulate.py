"""Bot que juega para comprobar que cada dificultad es jugable. Uso: python tools/simulate.py"""
import json
import random
from pathlib import Path

text = (Path(__file__).parent.parent / "js" / "config.js").read_text(encoding="utf-8")
CONFIG = json.loads(text.split("=", 1)[1].strip().rstrip(";"))


def play(level, limit=50):
    y, vy, score, pipes, dt, half = 290.0, 0.0, 0, [], 1 / 120, level["gap"] / 2
    while score < limit and y + 13 < 570:
        if not pipes or pipes[-1]["x"] < 360 - level["spacing"]:
            pipes.append({"x": 380, "mid": 140 + random.random() * 290, "done": False})
        target = next(p for p in pipes if p["x"] + 62 > 77)
        if y > target["mid"] + 22 and vy > 0:
            vy = CONFIG["flap"]
        vy += CONFIG["gravity"] * dt
        y = max(13, y + vy * dt)
        for p in pipes:
            p["x"] -= level["speed"] * dt
            if not p["done"] and p["x"] + 62 < 90:
                p["done"], score = True, score + 1
            if (y - 13 < p["mid"] - half or y + 13 > p["mid"] + half) \
                    and p["x"] < 103 and p["x"] + 62 > 77:
                return score
        pipes = [p for p in pipes if p["x"] > -72]
    return score


if __name__ == "__main__":
    for name, level in CONFIG["levels"].items():
        results = [play(level) for _ in range(100)]
        print(f"{name:8} media={sum(results) / 100:5.1f}  máximo={max(results)}")
