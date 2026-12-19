# Roll of Fate

A roll-and-collect RNG game with staff ranks, gift codes, online accounts, friends and trading.

Run locally: `npm start`

## Railway
Accounts are stored in a JSON file. Add a Railway Volume mounted at `/data` and set the variable `DATA_DIR=/data`, otherwise accounts are wiped on every redeploy.

## Server-authoritative game
All game rules live in `game.js` (shared) and run on the server: rolls, upgrades, points, credits, rebirth, gift codes and ranks cannot be edited from the browser. Gift codes are signed with `GIFT_KEY` (env var, optional; otherwise a key is generated and stored in the database) and are single-use across the whole game. The Secret card is a flat 1 in 500,000,000,000 for everyone.
