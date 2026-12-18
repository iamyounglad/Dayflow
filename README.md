# DAYFLOW

DAYFLOW is a mobile-first, installable planner and photography-business organizer with online account access and local-first records.

## Use DAYFLOW on Android now
1. Open https://iamyounglad.github.io/Dayflow/ in **Google Chrome** on your phone.
2. Sign up or sign in. Complete the email verification if requested.
3. In Chrome, tap **⋮ → Install app** (or **Add to Home screen**).
4. Launch DAYFLOW from the new home-screen icon. It opens in an app-like standalone window.

## Branding\n- Premium DAYFLOW app icon: dark graphite, metallic silver D mark, gold orbit/check and electric-blue lens accent. Chrome-installed shortcuts use this updated artwork.\n\n## Features
- Daily planner with categories, due dates and completion
- Photography client bookings and package price list
- Income, expenses, net balance and savings calculator
- Notes, quick capture, calculator and photoshoot checklist
- JSON backup and restore
- Account sign-in, email verification, password recovery and private per-account cloud sync
- Local-first access and service-worker app-shell caching for offline loading
- Due-task and booking notifications while the app is open (browser notification permission required)

## Deployment and checks
GitHub Actions validates required app files and JavaScript syntax, then deploys the app to GitHub Pages on pushes to main.

## Current platform note
DAYFLOW is a Progressive Web App (PWA), not yet a packaged Android APK. Installing it from Chrome adds an app icon and standalone launch experience without needing Play Store installation. Browser notification delivery while DAYFLOW is fully closed is not guaranteed; native push/background notification support requires a packaged/native implementation.
