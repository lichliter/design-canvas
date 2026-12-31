"""Talk with the user through the board.
  talk.py wait          blocks until they press Send, then prints what they sent
  talk.py say "text"    shows an answer on the board and clears the comments they sent"""
import json, pathlib, sys, time
ROOT = pathlib.Path(__file__).parent
INBOX, DONE = ROOT / "feedback", ROOT / "feedback" / "done"
def wait(hours=1.9):
    DONE.mkdir(parents=True, exist_ok=True); end = time.time() + hours * 3600
    while time.time() < end:
        (ROOT / "listening").touch()
        if new := sorted(INBOX.glob("*.json")):
            for file in new:
                data = json.loads(file.read_text())
                for c in data.get("comments", []): print(f"Comment on {c['on']}: {c['text']}")
                for c in data.get("changes", []): print(f"Changed: {c}")
                file.rename(DONE / file.name)
            (ROOT / "listening").unlink(missing_ok=True); return
        time.sleep(1)
    print("Nothing was sent. Run wait again to keep listening.")
if sys.argv[1:2] == ["wait"]: wait()
elif sys.argv[1:2] == ["say"] and len(sys.argv) == 3:
    temp = ROOT / "reply.tmp"; temp.write_text(json.dumps({"id": time.time_ns() // 1_000_000, "text": sys.argv[2]})); temp.replace(ROOT / "reply.json")
else: sys.exit(__doc__)
