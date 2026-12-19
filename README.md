# The Vedic Pulse — tested backend (Part A)

This folder holds the tested files that the Google AI Studio prompt ("Part A") creates: the Express backend,
the KP astrology engine (Swiss Ephemeris via swisseph-wasm), Razorpay, Firestore and Gemini integration,
Vercel config, and the browser helpers in `src/lib`.

How to use it:
1. Create a public GitHub repository and upload everything in this folder (keep the folder structure).
2. In Google AI Studio → Build → + → Import from GitHub, choose that repository.
3. Paste the prompt file into the Build box. AI Studio builds the frontend (`src/`) and keeps these files unchanged.

Checks: `npm install`, then `npm run selftest` (prints ALL ASTRO TESTS PASSED) and `npm run build`.

Licence: AGPL-3.0-or-later (required by the Swiss Ephemeris). Keep this repository public and set
SOURCE_CODE_URL to its URL, or buy the Swiss Ephemeris Professional Licence from Astrodienst AG.
City data: GeoNames (CC BY 4.0) via the all-the-cities package.
