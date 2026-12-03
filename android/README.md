# Stuff 3-Day — Native Android Home-Screen Widget

Native Kotlin Android implementation of **Stuff 3-Day**, featuring:
- Translucent dark home-screen widget showing **TODAY**, **TOMORROW**, **DAY AFTER TOMORROW**, and undated **SOMEDAY** tasks.
- Future-dated Someday tasks stay hidden from the widget until they reach the 3-day window (2 days before their due date), then automatically surface into **DAY AFTER TOMORROW** -> **TOMORROW** -> **TODAY**.
- Tapping any task on the widget opens **Completed**, **Edit Task & Date**, and **Delete**.
- Tapping the right edge of the widget opens the full **Organizer** window.

## Get Your Installable `.apk` Without Installing Android Studio

1. Download/export this project and push it to a GitHub repository (`main` or `master` branch).
2. Open your repository on GitHub and click the **Actions** tab.
3. Click the **Build Android APK** workflow run (or click **Run workflow**).
4. Once finished, download **Stuff3Day-apk** from the **Artifacts** section at the bottom of the run, unzip it to get `Stuff3Day.apk`, and install it on your Android device.
5. Long-press your Android home screen → **Widgets** → add **Stuff 3-Day Widget**.

## Build Locally in Android Studio

1. Open the `android/` folder in Android Studio.
2. Let Gradle sync, then choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
