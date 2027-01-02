# Design Canvas

A small design board for the browser. You drag, resize and retype a real screen by hand. Your coding agent reads what you changed, and the two of you have conversations right on the design.

![Two copies of a to-do list on the board, with layers on the left and properties on the right](docs/board.png)

It's a tool, not a product. Plain JavaScript and Python's standard library, nothing to install.

## Try it

You need Python 3.8 or newer.

```
git clone https://github.com/lichliter/design-canvas
cd design-canvas
python3 server.py
```

Open http://localhost:8123. It saves by itself.

## What it does

- Frames, text, icons, pictures and auto layout, with pages, layers and properties
- Lists with your own props, such as Done or Title. Change everything alike in the frame, or only what you picked
- "Mixed" where instances differ, and a dot beside what one instance overrides
- Comments on a piece or an area, with replies, emojis and times. Your AI can leave them too
- Snapping, distances, undo for changes and picks, light and dark

## Use it with an agent

Give your agent [SKILL.md](SKILL.md). It explains how to put your own screens on the board in `web/start.js`, and how to listen and answer:

```
python3 talk.py wait                   # prints your comments and changes as you comment or press Send
python3 talk.py say "Names are at 14"  # shows an answer on the board
```

## Your designs stay with you

The server listens on your own computer only, and git ignores everything you design. There is no sign-in, so don't put it on the internet.

## Thanks

The idea for comments came from [ibelick/skills](https://github.com/ibelick/skills).

## License

[MIT](LICENSE)
