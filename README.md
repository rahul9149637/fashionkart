<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/92eeef4b-8536-4ec1-976a-4ce0bf0caeaa

## Run Locally

**Prerequisites:** Node.js 22.5 or newer (the server uses the built-in SQLite driver)


1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env.local` and set the required `AUTH_SECRET` (32+ characters), `ADMIN_PASSWORD` (12+ characters, not a default), and `RAZORPAY_WEBHOOK_SECRET` (16+ characters) values. Also set `GEMINI_API_KEY`, `RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET` for AI and online payments. The server refuses to boot if required secrets are missing, weak, or known defaults.
3. Run the development app with `npm run dev`, or build and serve production assets with `npm run build` followed by `npm start`.

The backend persists catalog, inventory, accounts, events, reviews, and orders in `data/fashionkart.sqlite`. The database is ignored by Git and should be placed on a persistent volume in production. Rotate any previously exposed Gemini key in Google AI Studio before adding a replacement to your environment.

## Native mobile app

The `mobile/` directory contains the Expo/React Native client. See [`mobile/README.md`](mobile/README.md) for LAN API setup and development-build instructions.
