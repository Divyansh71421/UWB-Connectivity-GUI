# app.py
import random
import time
import eventlet
eventlet.monkey_patch()

from flask import Flask, render_template
from flask_socketio import SocketIO

app = Flask(__name__)
socketio = SocketIO(app, cors_allowed_origins="*", async_mode="eventlet")

# demo generator: emits phone_position and led_status every 0.4s
def generate_coords(status):
    # origin at (0,0), mapping on frontend will add +600,+600
    if status == 1:  # inside - near origin
        x = random.randint(-40, 40)
        y = random.randint(-40, 40)
    elif status == 2:  # left zone (x negative inside left semicircle)
        x = random.randint(-200, -40)
        y = random.randint(-200, 200)
    elif status == 4:  # right zone
        x = random.randint(40, 200)
        y = random.randint(-200, 200)
    elif status == 16:  # outside (distance > 230)
        while True:
            x = random.randint(-600, 600)
            y = random.randint(-600, 600)
            if (x**2 + y**2) ** 0.5 > 230:
                break
    else:
        x, y = 0, 0
    return x, y

def demo_task():
    print("[demo] started")
    leds = {"A1": True, "A2": True, "A3": True, "A4": True, "A5": True, "A6": True}
    while True:
        status = random.choice([1, 2, 4, 16])
        x, y = generate_coords(status)

        # random LED toggles
        for k in list(leds.keys()):
            if random.random() < 0.03:
                leds[k] = not leds[k]

        # emit exactly the two events your UI expects:
        socketio.emit("phone_position", {"x": x, "y": y, "status": status})
        socketio.emit("led_status", leds)

        # small delay
        time.sleep(0.4)

@app.route("/")
def index():
    return render_template("index.html")

if __name__ == "__main__":
    # start background demo
    socketio.start_background_task(demo_task)
    socketio.run(app, host="0.0.0.0", port=5000)
