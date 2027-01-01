"""Talk with the user through the board.
  talk.py wait                           blocks until they comment or press Send, then prints it
  talk.py say "text"                     a short answer for everything. It closes the comments they sent
  talk.py reply KEY "text"               answers in one comment, which stays open. KEY is in [brackets] in what wait prints
  talk.py react KEY 👍                   an emoji on what they wrote last, when no words are needed
  talk.py comment "PLACE" "text"         your own comment on a piece
  talk.py comment "PLACE" x,y,w,h "text" the same on an area of a frame, in the frame's own units
PLACE is an id or names, such as "List › Ours today › Title". Names in between may be left out. Add #2 for the second row of a list."""
import json, pathlib, sys, time
ROOT = pathlib.Path(__file__).parent
INBOX, DONE, NOTES = ROOT / "feedback", ROOT / "feedback" / "done", ROOT / "notes.json"
def wait(hours=1.9):
    DONE.mkdir(parents=True, exist_ok=True); end = time.time() + hours * 3600
    while time.time() < end:
        (ROOT / "listening").touch()
        # Comments come one by one. Wait for a short pause, so a few in a row arrive together.
        if (new := sorted(INBOX.glob("*.json"))) and time.time() - new[-1].stat().st_mtime > 8:
            for file in new:
                data = json.loads(file.read_text())
                for c in data.get("comments", []):
                    if "react" in c: print(f"{c['react'] or 'Reaction taken back'} [{c['key']}] on {c['on']}  (you wrote: {c['to']})"); continue
                    print(f"{'Reply' if c.get('to') else 'Comment'} [{c.get('key', '')}] on {c['on']}: {c['text']}" + (f"  (you wrote: {c['to']})" if c.get("to") else ""))
                for c in data.get("changes", []): print(f"Changed: {c}")
                file.rename(DONE / file.name)
            (ROOT / "listening").unlink(missing_ok=True); return
        time.sleep(1)
    print("Nothing was sent. Run wait again to keep listening.")
def post(**note):
    notes = json.loads(NOTES.read_text()) if NOTES.exists() else []
    note["id"] = max(time.time_ns() // 1_000_000, notes[-1]["id"] + 1 if notes else 0)
    temp = ROOT / "notes.tmp"; temp.write_text(json.dumps((notes + [note])[-200:])); temp.replace(NOTES)
def board():
    return json.loads((ROOT / "board.json").read_text()) if (ROOT / "board.json").exists() else sys.exit("Nobody has opened the board yet.")
def find(place):
    place, _, row = place.partition("#"); want = [w.strip().lower() for w in place.replace("›", ">").split(">")]; found = []
    def walk(page, node, path):
        names = path + [{(node.get("name") or "").lower(), str(node.get("text") or "").lower()}]; left = list(want[:-1])
        for names_ in names[:-1]:
            if left and left[0] in names_: left.pop(0)
        if node["id"].lower() == want[-1] or not left and want[-1] in names[-1]: found.append((len(path), -node.get("v", 0), page, node, path))
        for child in node.get("children", []): walk(page, child, names)
    for page in board()["pages"]:
        for node in page["nodes"]: walk(page, node, [{page["name"].lower()}])
    if not found: sys.exit(f"Nothing on the board is called “{place.strip()}”.")
    best = min(f[:2] for f in found); same = [f for f in found if f[:2] == best]
    if len(same) > 1: sys.exit("That fits more than one piece. Use an id or more names:\n" + "\n".join(f"  {n['id']}  {' › '.join(max(p, key=len) for p in path)}" for *_, n, path in same))
    return {"page": same[0][2]["id"], "id": same[0][3]["id"], "row": max(0, int(row or 1) - 1)}
a = sys.argv[1:]
if a == ["wait"]: wait()
elif a[:1] == ["say"] and len(a) == 2: post(kind="say", text=a[1])
elif a[:1] in (["reply"], ["react"]) and len(a) == 3:
    if not any(c.get("key") == a[1] for c in board().get("comments", [])): sys.exit(f"There is no comment {a[1]} on the board.")
    post(kind=a[0], to=a[1], text=a[2])
elif a[:1] == ["comment"] and len(a) in (3, 4):
    on = find(a[1])
    if len(a) == 4:
        try: x, y, w, h = map(float, a[2].split(","))
        except ValueError: sys.exit("An area is four numbers: x,y,w,h")
        on["area"] = {"x": x, "y": y, "w": w, "h": h}
    post(kind="comment", text=a[-1], **{"on": on})
else: sys.exit(__doc__)
