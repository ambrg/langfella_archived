# Langfella

Langfella helps you learn a language by reading. Open a text from the library or your own EPUB book and choose any word you don't know: its translation appears right there, so you never lose the story. Words you save come back as flashcards, together with the sentence you found them in. For now it is made for Turkish speakers who read English.

![The start page with a sentence whose words can be translated](docs/start-page.png)

![A chapter with the translations of the word garden](docs/reader.png)

![The library with six texts, and a place to add your own books](docs/library.png)

## Start it

You need [Node.js](https://nodejs.org) 20 or later and a Java 21 JDK (on Windows: `winget install Microsoft.OpenJDK.21`). Then, in the project folder:

```bash
npm start
```

This installs and builds whatever is missing, starts the app and opens it at <http://localhost:4000>. The first time takes a few minutes and needs the internet. Later starts take seconds. Press Ctrl+C to stop.

Create an account with any email address; no email is sent. Accounts, books and words are stored on your computer, in `backend/data/`. Delete that folder to start over.

Words are translated with a built-in dictionary, which needs no account. To translate phrases and other languages too, add a DeepL or Google key as described in [backend/README.md](backend/README.md#translation).

If something goes wrong, look in `backend/data/langfella.log`.

## What it can do

- Six texts from level A2 to C1, and import of your own EPUB books
- Translation of any word while you read, with its most common meanings, also offline
- Reading aloud, with the current sentence marked and a choice of voices and speeds. Microsoft Edge has the most natural voices; these need the internet
- Saved words with their original sentence, underlined wherever they appear until you know them
- Flashcards that come back at the right time: a forgotten word tomorrow, a known one after 3, 7, 16 days and so on
- Continues where you stopped reading

## How it is built

| Folder | Contents |
|---|---|
| `src/app/onboarding/` | Start page, login and sign-up |
| `src/app/in-app/` | Library, reader, words and flashcards |
| `src/app/shared/`, `src/app/core/` | Services, shared components, route guard and login handling |
| `backend/` | The API: accounts, texts, EPUB import, words, translation |
| `start.mjs` | The script behind `npm start` |

- Frontend: Angular 17 with server-side rendering. No UI library is used for the screens; colours, type and motion are defined in `src/assets/css/`.
- Backend: Java 21, Spring Boot 3 and an H2 database in a local file.

## Develop

Start the backend on <http://localhost:8000>:

```bash
cd backend
./mvnw spring-boot:run
```

Start the frontend in a second terminal. It opens at <http://localhost:4200> and reloads when you change the code:

```bash
npm ci
npx ng serve
```

Run the tests (the frontend tests need Chrome):

```bash
npx ng test --watch=false --browsers=ChromeHeadless
cd backend && ./mvnw test
```

## Origin

This is a fork of [sasavas/langfella_archived](https://github.com/sasavas/langfella_archived). The `backend/` folder continues [sasavas/langfellaapi](https://github.com/sasavas/langfellaapi), with its history.

The dictionary comes from [WikDict](https://www.wikdict.com) and [Wiktionary](https://www.wiktionary.org), under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The library texts come from [Project Gutenberg](https://www.gutenberg.org).

[DOCUMENTATION.md](DOCUMENTATION.md) and [CODE_REVIEW.md](CODE_REVIEW.md) are from May 2026 and describe the app before this work.
