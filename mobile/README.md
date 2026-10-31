# FashionKart Mobile

This is the native Expo client for FashionKart. It uses the existing Express API and SQLite-backed server; it does not duplicate catalog or order data locally.

## Setup

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env`.
3. Set `EXPO_PUBLIC_API_URL` to the computer's LAN IP and backend port, for example `http://192.168.1.10:3000`.
   - Android emulator: use `http://10.0.2.2:3000`.
   - iOS simulator: use `http://127.0.0.1:3000`.
4. Start the backend from the repository root with `npm start`.
5. Start Expo with `npm start`.

Razorpay uses `react-native-razorpay`, so payment testing requires a development build (`npm run android` or `npm run ios`) rather than Expo Go. The native callback is sent to the backend for signature verification before the order is persisted.
