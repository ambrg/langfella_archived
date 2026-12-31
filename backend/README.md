## TODO (Non-Functional Requirements)

- [ ] Security
- [ ] Localization
- [ ] Rate Limiting
- [x] Caching
- [x] Logging
- [x] Exception Handling
- [x] Request Validations

## TODO (Functional Requirements)

- [ ] E-book converter services
- 

## DEPLOY

### Private Settings/Api keys etc.

Define an api-keys.properties file and put the following settings in it
- translator.google.projectId [Google Cloud Console](https://console.cloud.google.com/welcome?project=langfella-6d941) You also need to log in to Google Cloud via google-cloud-sdk (link already includes the projectId, but kept the setting private anyway)
- translator.deepl.api-key [DeepL Account](https://www.deepl.com/en/your-account/keys)

Put the file in `src/main/resources/`. Git ignores it. One of the two services is enough. Without either, translations come back empty.

### Settings

Environment variables, all optional:

| Variable | Default | Purpose |
|---|---|---|
| `LANGFELLA_DB` | `./data/langfella` | Database file. Delete the `data/` folder to start over. |
| `LANGFELLA_JWT_SECRET` | random on every start | Base64 key that signs logins |
| `LANGFELLA_JWT_EXPIRATION_MS` | `3000000` (50 minutes) | Lifetime of a login. The app renews it on its own for 30 days after the last use. |
| `LANGFELLA_ALLOWED_ORIGINS` | `http://localhost:4200,http://localhost:4000` | Where the frontend runs |

## Resources on Spring Boot

Custom API Error Handling https://www.toptal.com/java/spring-boot-rest-api-error-handling
