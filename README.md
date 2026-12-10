# Daily Standup Update Generator

Build your daily task report and share directly to WhatsApp.

Live app: https://hashibux.github.io/daily-standup-generator/

## Features

- Add one or more projects with hours, delivery status, and Figma links
- Live WhatsApp message preview with character count
- Total hours auto-calculated
- Status preset chips (work in progress, need feedback, completed, in review)
- Copy for WhatsApp + Open in WhatsApp (wa.me share link)
- Footer mentions with reset to default
- Auto date (Asia/Dhaka, DD-MM-YYYY)

## Use

Just open the live link above. No install needed.

Or run locally:

```sh
# option 1: just open the file
open index.html

# option 2: serve locally
npx serve .
# or
python3 -m http.server 8000
```

Single-file app: `index.html` (Tailwind via CDN).
