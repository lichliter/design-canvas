"""Serves a design board and keeps it: server.py [port]. It listens on this computer only."""
import http.server, json, os, pathlib, sys, time
ROOT = pathlib.Path(__file__).parent
BOARD, HISTORY = ROOT / "board.json", ROOT / "history"
INBOX, LISTENING, NOTES = ROOT / "feedback", ROOT / "listening", ROOT / "notes.json"
HISTORY.mkdir(exist_ok=True)
INBOX.mkdir(exist_ok=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a): super().__init__(*a, directory=str(ROOT / "web"))
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache"); super().end_headers()
    def do_GET(self):
        if self.path == "/status":
            heard = LISTENING.exists() and time.time() - LISTENING.stat().st_mtime < 6
            design = max(f.stat().st_mtime_ns for f in (ROOT / "web").iterdir() if f.is_file())
            body = json.dumps({"listening": heard, "design": str(design), "notes": json.loads(NOTES.read_text()) if NOTES.exists() else []}).encode()
        elif self.path == "/board": body = BOARD.read_bytes() if BOARD.exists() else b"null"
        else: return super().do_GET()
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers(); self.wfile.write(body)
    def do_PUT(self):
        size = int(self.headers.get("Content-Length", 0))
        # A custom header keeps other websites from writing here.
        if self.path != "/board" or size > 8_000_000 or self.headers.get("X-Canvas") != "1": return self.send_error(400)
        try:
            board = json.loads(self.rfile.read(size)); board["pages"][0]["nodes"]  # An old tab can't write its old format.
            data = json.dumps(board, separators=(",", ":"))
        except (ValueError, KeyError, IndexError, TypeError): return self.send_error(400)
        kept = sorted(HISTORY.glob("*.json"))
        if BOARD.exists() and (not kept or time.time() - kept[-1].stat().st_mtime > 300):
            (HISTORY / time.strftime("%m%d-%H%M%S.json")).write_text(BOARD.read_text())
            for old in kept[:-60]: old.unlink()
        temp = BOARD.with_suffix(f".{time.time_ns()}.tmp"); temp.write_text(data); os.replace(temp, BOARD)
        self.send_response(204); self.end_headers()
    def do_POST(self):
        size = int(self.headers.get("Content-Length", 0))
        if self.path != "/feedback" or size > 200_000 or self.headers.get("X-Canvas") != "1": return self.send_error(400)
        try: data = json.dumps(json.loads(self.rfile.read(size)), indent=1)
        except ValueError: return self.send_error(400)
        name = f"{time.time_ns()}.json"; temp = INBOX / (name + ".tmp"); temp.write_text(data); os.replace(temp, INBOX / name)
        self.send_response(204); self.end_headers()
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer.request_queue_size = 64  # Pages load many files at once.
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 8123), Handler).serve_forever()
