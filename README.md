# SANOZA

**SANOZA Family** is a blue-themed, mobile-friendly social community demo.

## Features

- Register and sign in with an email address or phone number
- Create a profile and edit your display name and bio
- Share text and photos, like posts, and add comments
- Contact SANOZA on WhatsApp at [+27 74 575 1139](https://wa.me/27745751139)
- Responsive layout for phones, tablets, and desktop

## Preview and data

This static preview saves accounts, profiles, posts, photos, likes, and comments in the current browser's local storage. It does not provide shared accounts or a server-side database: activity is not visible to other visitors or across browsers/devices. Passwords are salted and hashed in the browser, but this preview is not a production authentication service. Do not use a real or reused password. A backend with secure authentication and shared storage is required before using this as a live multi-user social network.

## Local development

Open `index.html` in a browser, or serve this directory with any static web server. The app uses browser `localStorage` and Web Crypto; use HTTPS or `localhost` for account creation.

## Deployment

The GitHub Actions workflow publishes the site to GitHub Pages whenever changes are pushed to `main`. Once enabled, the public site is available at:

`https://sanoza599-cell.github.io/SANOZA/`
