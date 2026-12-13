# Daily Standup Update Generator — shadcn × Dark Mode

Build your daily task report and share directly to WhatsApp.

## 🚀 Live Demo

**👉 [Open the app](https://hashibux.github.io/daily-standup-generator/)**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Open_App-25d366?style=for-the-badge)](https://hashibux.github.io/daily-standup-generator/)

## Stack

- React 19 + Vite 8
- Tailwind CSS v4
- shadcn-style UI (`src/components/ui`: button, card, input, label, badge, separator)
- lucide-react icons
- Dark mode only (no toggle)

## Features

- One card per task: name, hours, status, remaining estimate, dependency, link
- Live WhatsApp message preview with character count (dark bubble `#005c4b`)
- Total working hours auto-calculated
- Status preset chips (🟢 Ready / 🟡 In Progress / 🔴 Blocked or Needs Review)
- Copy for WhatsApp + Open in WhatsApp (wa.me share link)
- Auto date (Asia/Dhaka, DD-MM-YYYY); blank fields are hidden from the report
- Toast feedback (no `alert()`)

## Dev

```sh
npm install
npm run dev
npm run build   # outputs dist/
```

Deploys to GitHub Pages from the `docs/` folder (rebuild with `npm run build`, then copy `dist/*` → `docs/`).

## Sound credits

Footer firework SFX (local files in `src/assets/sfx/`):

- Boom take A — “Large firework, distant boom, long echo .stereo.wav” by Dan_AudioFile, via Freesound, licensed CC-BY 4.0 (https://freesound.org/people/Dan_AudioFile/sounds/616284/)
- Boom take B, whistle whoosh, crackle fizz — Sonilo royalty-free SFX (https://sonilo.com/), no attribution required
