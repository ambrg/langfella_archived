# Langfella

Langfella is a language-learning app for reading in a foreign language. Import an EPUB or pick an article from the library, select a word to translate it, listen to the chapter, and save words to review as flashcards.

This repository is a fork of [sasavas/langfella_archived](https://github.com/sasavas/langfella_archived) and contains the frontend only.

## Stack

Angular 17 (standalone components, server-side rendering), Angular Material, and Capacitor 5 for Android and iOS. Tests run on Karma and Jasmine.

## Getting started

You need Node.js 22 and Chrome (for the tests).

```bash
npm ci
npm run dev
```

The app opens at <http://localhost:4200>. `npm run dev` also makes it reachable from other devices on your network.

### Backend

The app needs a separate REST API, which is not part of this repository. Without it the public pages load, but login, articles, translation and saved words do not work.

The API address is `apiBaseUrl` in `src/environments/environment.ts` (development) and `src/environments/environment.prod.ts` (production). Both currently point to `http://localhost:8000`.

## Build and test

```bash
npm run build
npm start
npx ng test --watch=false --browsers=ChromeHeadless
```

`npm start` serves the production build at <http://localhost:4000>.

## More documentation

- [DOCUMENTATION.md](DOCUMENTATION.md): code structure, routes and services
- [CODE_REVIEW.md](CODE_REVIEW.md): review from May 2026

Both were written before some later fixes. For example, route guards, the auth interceptor and environment files now exist.
