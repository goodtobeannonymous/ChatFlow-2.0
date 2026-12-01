[README.md](https://github.com/user-attachments/files/35694651/README.md)
# ChatFlow 2.0 — Alpha 1

A separate development line for ChatFlow. The original ChatFlow repository is not modified.

## Alpha 1 scope
- New Liquid Glass-inspired application shell.
- Four destinations: Archives, Search, Insights and Appearance.
- Floating bottom dock.
- Five selectable visual presets: Liquid Glass, AMOLED, Pearl, Aurora and Forest.
- Local TXT import for the currently supported WhatsApp-style timestamp format.
- Basic conversation reader and IndexedDB-based local archive persistence.
- Android WebView wrapper and GitHub Actions APK build.

## Build an APK with GitHub Actions
1. Create a new empty GitHub repository, for example `ChatFlow-2.0`.
2. Upload the contents of this folder to the repository root (not the containing folder).
3. Open Actions and run **Build ChatFlow 2.0 Alpha 1 APK**, or push to `main`.
4. Download the `ChatFlow-2.0-Alpha1-debug-apk` artifact from the completed workflow.

## Local build
Requires JDK 17, Android SDK Platform 35 and Gradle 8.9:

```bash
gradle assembleDebug
```

## Important Alpha 1 limitations
- The importer currently supports the WhatsApp-style timestamp format documented in the original ChatFlow README. Messenger and Instagram export parsers are not included yet.
- The reader renders the latest 180 messages at a time; full pagination and advanced charts are later milestones.
- Liquid Glass adjustment sliders and platform-specific bubble accents are planned for Alpha 2.
- This is source code for an early alpha. Build and test on a device before treating it as a release.

## Privacy
Imported text is processed in the WebView and saved in app-local browser storage. The app has no network API or analytics integration. Android backup is disabled in the manifest.
