[Uploading README.md…]()
# ChatFlow 2.0 — Alpha 2

A refreshed Android conversation archive with two-sided chat rendering, editable participant identity, avatar selection, premium themes, glass intensity controls, search, and local conversation insights.

## Build
- Android Studio: open this folder and let Gradle sync.
- JDK: 17
- Android Gradle Plugin: 8.7.3
- Gradle: 8.9
- Compile / Target SDK: 35
- Minimum SDK: 23

GitHub Actions workflow: `.github/workflows/build-apk.yml`. Push to `main` or run it manually. Download the `ChatFlow-2.0-Alpha2-debug-apk` artifact.

## Import format
The importer accepts TXT and JSON files. JSON may be a message array or an object containing `messages`, `conversation`, `chat`, or `data`. Message fields supported include `sender/from/author/name/participant`, `text/message/content/body`, and `date/timestamp/time/datetime`.

For TXT, the most reliable format is one message per line:
`2026-11-26 05:20 - Sender Name: Message text`

After importing, open Archives and choose which participant represents you. Your messages appear on the right; everyone else appears on the left. The conversation name and contact avatar are editable.

## Notes
- Data is stored locally in WebView local storage on the device.
- This is an offline archive viewer, not a live WhatsApp/Messenger/Instagram client.
- Alpha 2's importer is deliberately generic. Some platform export formats may need a dedicated parser in a later update.
- Analytics use timestamps when the imported file provides them. Missing timestamps are not guessed.
