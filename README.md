# Enzi Movies

Enzi Movies is an Android and web app for browsing movies and TV shows and watching them on your phone or tablet. Maintained by [Enzizy](https://github.com/Enzizy).

[Download the Android APK](https://github.com/Enzizy/Enzi-Movies/releases/latest)

## Watch

- Browse the TMDB catalog with your own read access token.
- Open fullscreen playback in one tap and switch sources using **Servers**.
- Play local videos and direct HTTPS MP4 and HLS links.
- Download direct media files for offline playback.

Enzi Movies supports Android 7.0 and newer on ARM64, ARMv7, and x86_64. See the [Android setup and build guide](android/README.md).

## Home Screen web app

Import this repo as a Vite project in Vercel. The included `vercel.json` builds and serves the static `dist-web` folder. You can also publish that folder on another static HTTPS host.

On your iPhone, open the site in Safari. Tap **Share → Add to Home Screen**, enable **Open as Web App** if shown, then tap **Add**. Enter your TMDB Read Access Token in the Home Screen app. The web build stores the token in your browser for that site. There is no build-time token to configure.

The web app contacts TMDB and video sources directly. Use the server picker for catalog playback. If a server fails to load, choose **Use VidRift** to switch inside the player or **Retry in app** to try again. The app can record that you opened a title. Playback position inside a third-party player depends on that provider.

The **Downloads** page plays direct HTTPS MP4 and HLS links and opens videos from Files. Save direct media files from sources that allow cross-origin downloads, and keep Downloads open until the save finishes. The app shell and saved videos are available offline after the first online visit, subject to browser storage and playback support. Use **Save a copy** to export a downloaded video to your device for playback outside the app.

To preview the web build locally with Node.js 22.12 or newer:

```sh
npm ci --ignore-scripts
npm run build:web
npm run preview:web
```

## License

Enzi Movies is a modified work distributed under [GPLv3](LICENSE). See the [credits and modification notice](NOTICE.md).
