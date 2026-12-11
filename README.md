# Hold Up – pause before you buy

**Hold Up** is a mindful spending web app that helps users avoid impulse purchases. Add a product you want to buy, choose a waiting period (24 hours, 3 days or 7 days) and, when the wait is over, answer one honest question: *"Do I still want this?"*. Every item you skip is added to your total money saved.

**Live app:** https://wait-want-wallet.lovable.app

The idea is based on my own survey (44 respondents): 88.6% made at least one unplanned purchase in the last 30 days, and tracking saved money was the feature rated as most motivating.

## Features

- Registration, login and logout (Supabase Auth)
- Protected pages – only logged-in users can see their data
- **Dashboard** with total money saved and item counters (Waiting, Ready to decide, Bought, Skipped)
- **Add item** form: name, price, category, link, reason and waiting period
- **My Items** list with status filters and a countdown
- **Item details** with the "Do I still want this?" decision (buy it or skip it)
- Each user sees only their own data (Row Level Security)

## Pages

| Page | Route |
| --- | --- |
| Landing | `/` |
| Register / Login | `/register`, `/login` |
| Dashboard | `/dashboard` |
| Add item | `/items/new` |
| My Items | `/items` |
| Item details | `/items/:id` |

## Technologies

- React + TypeScript, Vite
- Tailwind CSS
- Supabase (authentication and PostgreSQL database, via Lovable Cloud)
- Built with [Lovable](https://lovable.dev) using AI prompts

## How to run locally

You need Node.js and npm.

```sh
git clone https://github.com/robertbaric939-alt/wait-want-wallet.git
cd wait-want-wallet
npm i
npm run dev
```

## Author

Robert Barić – [GitHub profile](https://github.com/robertbaric939-alt)
