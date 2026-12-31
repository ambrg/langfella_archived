# Langfella

Langfella is a language-learning app for reading in a foreign language. Import an EPUB or pick an article from the library, select a word to translate it, listen to the chapter, and save words to review as flashcards.

This repository is a fork of [sasavas/langfella_archived](https://github.com/sasavas/langfella_archived). The `backend/` folder comes from [sasavas/langfellaapi](https://github.com/sasavas/langfellaapi).

## Stack

- Frontend: Angular 17 (standalone components, server-side rendering), Angular Material, and Capacitor 5 for Android and iOS. Tests run on Karma and Jasmine.
- Backend: Java 21, Spring Boot 3, and an H2 database in a local file.

## Getting started

You need Node.js 22, Java 21 and Chrome (for the tests).

Start the backend, which listens on <http://localhost:8000>:

```bash
cd backend
./mvnw spring-boot:run
```

Start the frontend in a second terminal:

```bash
npm ci
npm run dev
```

The app opens at <http://localhost:4200>. `npm run dev` also makes it reachable from other devices on your network, but login only works on the computer that runs the backend.

Translations need an API key. See [backend/README.md](backend/README.md).

## Build and test

```bash
npm run build
npm start
npx ng test --watch=false --browsers=ChromeHeadless
cd backend && ./mvnw package
```

`npm start` serves the production build at <http://localhost:4000>.

## More documentation

- [DOCUMENTATION.md](DOCUMENTATION.md): code structure, routes and services
- [CODE_REVIEW.md](CODE_REVIEW.md): review from May 2026

Both were written before some later fixes. For example, route guards, the auth interceptor and environment files now exist.
