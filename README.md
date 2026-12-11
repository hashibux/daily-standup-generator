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
- Dark mode by default (class-based, with light/dark toggle)

## Features

- Add one or more projects with hours, delivery status, and Figma links
- Live WhatsApp message preview with character count (dark bubble `#005c4b` in dark mode)
- Total hours auto-calculated
- Status preset chips (work in progress, need feedback, completed, in review)
- Copy for WhatsApp + Open in WhatsApp (wa.me share link)
- Footer mentions with reset to default
- Auto date (Asia/Dhaka, DD-MM-YYYY)
- Toast feedback (no `alert()`)

## Dev

```sh
npm install
npm run dev
npm run build   # outputs dist/
```

Deploys to GitHub Pages from the `docs/` folder (rebuild with `npm run build`, then copy `dist/*` → `docs/`).
