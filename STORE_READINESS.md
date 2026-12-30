# Store readiness

This branch wraps the approved Glencoe viewer as Android and iOS apps with Capacitor. The web app stays at the repository root so GitHub Pages can keep serving the PWA. Native apps load the same files from inside the app bundle. They do not open the GitHub Pages URL.

Nothing in this branch submits, uploads, or publishes to Google Play or the App Store.

## Change the app id, name, or signing in one place

Edit `app-config.json`:

```json
{
  "appId": "au.com.glencoe.viewer",
  "appName": "Glencoe 3D",
  "versionName": "1.0.0",
  "versionCode": 1,
  "iosBuildNumber": "1"
}
```

Then run:

```sh
npm run apply-config
```

That writes the id and name into `capacitor.config.json`, the Android `applicationId` and display name, and the iOS bundle identifier and display name. `au.com.glencoe.viewer` is a placeholder until the owner chooses a personal or Glencoe developer account.

Signing keys are not in the repository.

Android release signing, when a keystore exists:

1. Copy `android/keystore.properties.example` to `android/keystore.properties`.
2. Point `storeFile` at the keystore and fill in the passwords.
3. Run the release build again.

Without that file, `bundleRelease` produces an unsigned AAB. That is enough to check the build. Play Console needs a signed upload.

iOS App Store signing needs the owner's Apple Developer team in Xcode (`DEVELOPMENT_TEAM`). Simulator builds here used `CODE_SIGNING_ALLOWED=NO`.

## Build Android

Requirements: JDK 21, Android SDK platform 37.0, build-tools 35 or newer.

```sh
npm install
npm run sync
cd android
./gradlew assembleDebug
./gradlew bundleRelease
```

Outputs:

- Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`
- Release AAB: `android/app/build/outputs/bundle/release/app-release.aab`

## Build iOS

Requirements: Xcode with an iOS Simulator runtime.

```sh
npm install
npm run sync
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -sdk iphonesimulator -destination 'platform=iOS Simulator,name=iPhone 27.2' \
  CODE_SIGNING_ALLOWED=NO build
```

An App Store archive needs a Mac with the owner's signing certificate and provisioning profile. That step is not done here.

## What the native apps add

- IFC, DXF, 3DS, and PDF files can be opened from the iOS Files app, Share, and Open in Glencoe 3D.
- Android registers Open with and the share sheet for those types.
- The viewer, drawings, and scripts are packaged in the app, so a phone can open a stored file with no network.
- Icons and the launch screen use the Glencoe G mark on the dark brand background.
- The layout already uses safe-area insets for the notch and home indicator.
- Files stay in on-device storage. The app does not upload drawings, and it has no analytics or tracking code.
- DWG is not supported.

## What each store still needs from the owner

Both stores:

- A developer account. The owner has not chosen a personal account or a Glencoe account.
- The final app id, if `au.com.glencoe.viewer` should change.
- A privacy policy URL.
- Store listing screenshots from a phone, plus the short and full descriptions.
- A support contact.
- Confirmation that the Glencoe name and mark may be used on the store listing.

Google Play:

- A signed AAB, uploaded by the owner.
- Data safety answers. Based on this code: the app does not collect or share user data, does not use analytics, and does not create accounts. Files the user opens are stored on the device only. The Android package still declares the normal `INTERNET` permission from the Capacitor template; the viewer itself does not send drawings anywhere.
- Content rating questionnaire.
- Target audience. This is a work tool for adults on site, not a children's app.

Apple App Store:

- An Apple Developer Program membership, signing certificate, and provisioning profile.
- App Privacy answers. Based on this code: Data Not Collected. No tracking, no account, no third-party analytics.
- Screenshots for the required iPhone sizes, and iPad if the owner wants iPad listed.
- Export compliance. The app does not implement its own encryption beyond the HTTPS stack the OS already provides.
- Age rating.

## App Store guideline 4.2

Apple rejects apps that are only a website in a wrapper. This build is more than a bookmark of the GitHub Pages site: the viewer is bundled, it works offline, and it registers as a viewer for IFC, DXF, 3DS, and PDF so Files and the share sheet can hand a drawing to the app.

That lowers the 4.2 risk. It does not remove it. The screens are still the web viewer inside a native shell. A reviewer can still say the experience is a wrapped site if the native file handoff fails on their device, or if the listing looks like a thin wrapper. Before submission, the owner should open each file type from Files on a real iPhone and keep those screenshots for review notes.

## What this environment verified

- Android debug APK and unsigned release AAB built.
- iOS Simulator build succeeded on Xcode 27.2.
- On the iPhone simulator, IFC, R12 DXF, 3DS, and PDF samples opened in the native app. The PDF arrived through the share sheet. The IFC, DXF, and 3DS samples were handed to the app as files and then opened from the on-device list.
- The Android emulator could not start on this VM: hardware virtualization is unavailable (`kern.hv_support` is 0, HVF failed). Android on-device open was not run here.
