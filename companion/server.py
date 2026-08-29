"""
Discord Rich Presence - Companion Server (Python implementation)
Supports WebSocket Bridge and Discord Named Pipe / IPC Socket
"""

import sys
import os
import json
import time
import struct
import socket
import threading
import asyncio
from http.server import HTTPServer, BaseHTTPRequestHandler

OP_HANDSHAKE = 0
OP_FRAME = 1
OP_CLOSE = 2
OP_PING = 3
OP_PONG = 4

DEFAULT_CLIENT_ID = "1205001234567890123"

class DiscordIPC:
    def __init__(self, client_id=DEFAULT_CLIENT_ID):
        self.client_id = client_id
        self.sock = None
        self.connected = False

    def get_pipe_path(self, i=0):
        if sys.platform == 'win32':
            return f"\\\\?\\pipe\\discord-ipc-{i}"
        for env_var in ('XDG_RUNTIME_DIR', 'TMPDIR', 'TMP', 'TEMP'):
            path = os.environ.get(env_var)
            if path:
                return os.path.join(path, f"discord-ipc-{i}")
        return f"/tmp/discord-ipc-{i}"

    def connect(self):
        if self.connected:
            return True
        for i in range(10):
            pipe_path = self.get_pipe_path(i)
            try:
                if sys.platform == 'win32':
                    self.sock = open(pipe_path, 'r+b', buffering=0)
                else:
                    self.sock = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM)
                    self.sock.connect(pipe_path)
                self.connected = True
                self.send_handshake()
                print(f"[Discord] Connected via {pipe_path}")
                return True
            except Exception:
                continue
        print("[Discord] Could not connect to Discord client IPC. Retrying...")
        return False

    def send_handshake(self):
        payload = json.dumps({"v": 1, "client_id": self.client_id})
        self.send(OP_HANDSHAKE, payload)

    def send(self, op, payload):
        if not self.connected or not self.sock:
            return
        data = payload.encode('utf-8')
        header = struct.pack('<II', op, len(data))
        try:
            if sys.platform == 'win32':
                self.sock.write(header + data)
                self.sock.flush()
            else:
                self.sock.sendall(header + data)
        except Exception as e:
            print(f"[Discord] Send error: {e}")
            self.connected = False

    def set_activity(self, activity):
        if not self.connected:
            if not self.connect():
                return
        packet = {
            "cmd": "SET_ACTIVITY",
            "args": {
                "pid": os.getpid(),
                "activity": {
                    "details": activity.get("details"),
                    "state": activity.get("state"),
                    "timestamps": activity.get("timestamps"),
                    "assets": {
                        "large_image": activity.get("largeImageKey"),
                        "large_text": activity.get("largeImageText"),
                        "small_image": activity.get("smallImageKey"),
                        "small_text": activity.get("smallImageText")
                    } if (activity.get("largeImageKey") or activity.get("smallImageKey")) else None,
                    "buttons": [{"label": b.get("label", "Open Link")[:32], "url": b.get("url")} for b in activity.get("buttons", [])] if activity.get("buttons") else None
                } if activity else None
            },
            "nonce": str(time.time())
        }
        self.send(OP_FRAME, json.dumps(packet))

    def clear_activity(self):
        self.set_activity(None)

discord_client = DiscordIPC()

class SimpleHTTPHandler(BaseHTTPRequestHandler):
    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type')
        self.end_headers()

    def do_POST(self):
        content_length = int(self.headers.get('Content-Length', 0))
        post_data = self.rfile.read(content_length)
        try:
            data = json.loads(post_data.decode('utf-8'))
            cmd = data.get('cmd')
            if cmd == 'SET_ACTIVITY':
                print(f"[Python Companion] Set Activity: {data.get('activity')}")
                discord_client.set_activity(data.get('activity'))
            elif cmd == 'CLEAR_ACTIVITY':
                print("[Python Companion] Clear Activity")
                discord_client.clear_activity()
            
            self.send_response(200)
            self.send_header('Access-Control-Allow-Origin', '*')
            self.send_header('Content-Type', 'application/json')
            self.end_headers()
            self.wfile.write(b'{"status": "OK"}')
        except Exception as e:
            self.send_response(400)
            self.end_headers()

def run_server():
    server = HTTPServer(('127.0.0.1', 3020), SimpleHTTPHandler)
    print("====================================================")
    print("   DISCORD RPC COMPANION (PYTHON DAEMON)            ")
    print("   Listening on http://127.0.0.1:3020               ")
    print("====================================================")
    discord_client.connect()
    server.serve_forever()

if __name__ == '__main__':
    run_server()
