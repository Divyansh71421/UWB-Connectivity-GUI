import eventlet
eventlet.monkey_patch()

import time
import struct
import threading
from flask import Flask, render_template
from flask_socketio import SocketIO
import can



# ------------------------------
# CAN CONFIGURATION
# ------------------------------
CHANNEL = "PCAN_USBBUS1"   # <-- CHANGE if your PCAN uses a different channel
BITRATE = 500000
DATA_BITRATE = 2000000
fd_timing = {
    "f_clock":80000000,
    "nom_brp":4, "nom_tseg1":29, "nom_tseg2":10, "nom_sjw":10,
    "data_brp":2, "data_tseg1":15, "data_tseg2":4, "data_sjw":4
}

# IDs we expect
ANCHOR_IDS = [0x111, 0x112, 0x113, 0x114, 0x115, 0x116]
POSITION_ID = 0x222

# LED tracking
last_seen = {aid: 0 for aid in ANCHOR_IDS}
LED_TIMEOUT = 1.0   # seconds


# ------------------------------
# FLASK + SOCKET.IO
# ------------------------------
app = Flask(__name__)
# socketio = SocketIO(app, cors_allowed_origins="*")
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')


@app.route("/")
def index():
    return render_template("index.html")


# ------------------------------
# 0x222 DECODER
# ------------------------------
def decode_position_222(data: bytes):
    """
    data = 8 bytes CAN FD frame
    byte0-1: X (MSB first)
    byte2-3: Y (MSB first)
    byte7: status byte
    """
    if len(data) < 8:
        return None

    x_raw = (data[0] << 8) | data[1]
    y_raw = (data[2] << 8) | data[3]
    status = data[7]

    # Convert unsigned to signed 16-bit
    if x_raw > 32767:
        x = x_raw - 65536
    else:
        x = x_raw

    if y_raw > 32767:
        y = y_raw - 65536
    else:
        y = y_raw

    return x, y, status


# ------------------------------
# CAN READER THREAD
# ------------------------------
def can_reader():
    print("Starting CAN reader thread...")
    bus = can.Bus(interface='pcan', channel='PCAN_USBBUS1', fd=True, **fd_timing)

    while True:
        msg = bus.recv(0.01)  # non-blocking

        now = time.time()

        # --------------------------
        # NO MESSAGE → update LEDs
        # --------------------------
        for aid in ANCHOR_IDS:
            if now - last_seen[aid] > LED_TIMEOUT:
                socketio.emit("led_status", {
                    f"A{ANCHOR_IDS.index(aid)+1}": False
                })

        # No CAN frame received
        if msg is None:
            continue

        # --------------------------
        # ANCHOR IDs 111-116
        # --------------------------
        if msg.arbitration_id in ANCHOR_IDS:
            idx = ANCHOR_IDS.index(msg.arbitration_id)
            last_seen[msg.arbitration_id] = now

            socketio.emit("led_status", {
                f"A{idx+1}": True
            })

        # --------------------------
        # POSITION FRAME 0x222
        # --------------------------
        elif msg.arbitration_id == POSITION_ID:
            result = decode_position_222(msg.data)
            if result:
                x, y, status = result
                socketio.emit("phone_position", {
                    "x": x,
                    "y": y,
                    "status": status
                })
        time.sleep(0.001)


# ------------------------------
# START THREAD
# ------------------------------
# def start_background_threads():
#     t = threading.Thread(target=can_reader, daemon=True)
#     t.start()
def start_background_threads():
    socketio.start_background_task(can_reader)


# ------------------------------
# MAIN
# ------------------------------
if __name__ == "__main__":
    start_background_threads()
    socketio.run(app, host="0.0.0.0", port=5000)
