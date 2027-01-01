# our-
project about our groop of people

New Year countdown, then a look back at your Telegram chats.

- `npm run dev` starts the site on this computer. `npm run dev -- --host` also opens it to phones on the same Wi-Fi.
- `npm test` checks the countdown and the Telegram reader.
- While developing, add `?at=2026-12-31T23:59:45` to the address to preview midnight.

## Publishing

1. Run the site locally, open your export, tick the chats and check every slide.
2. Click "Save the version to publish" and put the downloaded `wrapped.json` in `public/`.
3. Deploy to Vercel. It detects Vite by itself.

`wrapped.json` is public once deployed, even before midnight. It holds totals, first names, awards, emoji,
repeated phrases, swear words, and the quotes and arguments picked by hand in `src/picks.js`, but no other messages or videos. Keep Telegram exports out of this folder.

The card stack and the falling swear words come from [React Bits](https://reactbits.dev) (licence in `src/reactbits/`), which use Motion and Matter.js.
