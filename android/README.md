# 404 LEGEND Android app

A splash screen and a full-screen view of https://system.404legend.space, with a "no internet" screen.
Website changes show up in the app by themselves; a new release is only needed when this folder changes.

## Release

1. Raise `versionCode` and `versionName` in `app/build.gradle`.
2. `./gradlew assembleRelease` (JDK 17+, Android SDK 35).
3. Upload `app/build/outputs/apk/release/app-release.apk` to a GitHub release, named exactly
   `404-legend.apk`: the download link in the system always points at the latest release.

The signing key is not in this repo. It is read from `Documents/404-legend-app-key/` in the user's
home folder. Without that same key, phones refuse to update the installed app.
