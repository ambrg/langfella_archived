## TODO (Non-Functional Requirements)

- [ ] Security
- [ ] Localization
- [ ] Rate Limiting
- [x] Caching
- [x] Logging
- [x] Exception Handling
- [x] Request Validations

## TODO (Functional Requirements)

- [x] E-book converter services

## DEPLOY

### Private Settings/Api keys etc.

Define an api-keys.properties file and put the following settings in it
- translator.google.projectId [Google Cloud Console](https://console.cloud.google.com/welcome?project=langfella-6d941) You also need to log in to Google Cloud via google-cloud-sdk (link already includes the projectId, but kept the setting private anyway)
- translator.deepl.api-key [DeepL Account](https://www.deepl.com/en/your-account/keys)

Put the file in `src/main/resources/`. Git ignores it. Both are optional, see [Translation](#translation).

### Settings

Environment variables, all optional:

| Variable | Default | Purpose |
|---|---|---|
| `LANGFELLA_DB` | `./data/langfella` | Database file. Delete the `data/` folder to start over. |
| `LANGFELLA_JWT_SECRET` | random on every start | Base64 key that signs logins |
| `LANGFELLA_JWT_EXPIRATION_MS` | `3000000` (50 minutes) | Lifetime of a login. The app renews it on its own for 30 days after the last use. |
| `LANGFELLA_ALLOWED_ORIGINS` | `http://localhost:4200,http://localhost:4000` | Where the frontend runs |

## Library

Every `.txt` file in `src/main/resources/library/` is a text that all users can read. The backend adds new files to the database when it starts, in the order of their names. A text that is already there (same title) is left alone, so changes to its file only show up in a new database.

```text
title: The Gift of the Magi
author: O. Henry
level: B2
language: en
source: https://www.gutenberg.org/ebooks/7256

# Chapter title

A paragraph. Blank lines separate paragraphs.
```

The current texts are in the public domain in the United States and come from [Project Gutenberg](https://www.gutenberg.org). Their levels are estimates.

## Translation

Translations from English to Turkish work without an account or the internet, because the backend has a dictionary of about 48,000 words and phrases. It also finds inflected forms: "went" gives the translations of "go". It can't translate phrases that are not in it, or other languages. With an API key for DeepL or Google (see above), those work too, and the answer of the service comes before those of the dictionary.

| File in `src/main/resources/dictionary/` | Contents |
|---|---|
| `en-tr.tsv` | The dictionary |
| `en-tr-corrections.tsv` | Entries that replace those in `en-tr.tsv`. Fix a wrong translation here. |
| `en-irregular.tsv` | Irregular forms, such as "went", and words that only look like a form, such as "thing" |

`en-tr.tsv` comes from [WikDict](https://www.wikdict.com), which is made from [Wiktionary](https://www.wiktionary.org). It was shortened for this app and is available under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## EPUB import

`POST /api/articles/epub` takes the text out of an EPUB 2 or 3 file of up to 50 MB. Only the user who imported a book can read it. Images are left out, and copy-protected (DRM) books are refused.

## Resources on Spring Boot

Custom API Error Handling https://www.toptal.com/java/spring-boot-rest-api-error-handling
