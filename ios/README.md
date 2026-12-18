# Enzi Movies for iPhone

This project runs Enzi's bundled interface in a native WebKit view on iOS 17 or later. The interface and ad filters ship with the app. Catalog requests and videos go directly to their providers.

## Install from Windows

1. Open the latest successful [iPhone build](https://github.com/Enzizy/Enzi-Movies/actions?query=branch%3Acodex%2Fios-native-blocking) while signed into GitHub. Under **Artifacts**, download **EnziMovies-iPhone**. Extract the outer ZIP once to get **EnziMovies.ipa**.
2. Install iTunes for the Apple device drivers and [iloader for Windows](https://github.com/nab138/iloader/releases/latest). Connect your unlocked iPhone by USB, tap **Trust** and enter the device passcode on the phone.
3. Open iloader, select the iPhone, sign in with your Apple Account and import **EnziMovies.ipa**. The IPA is unsigned. iloader signs it for your device and installs it.
4. If prompted, trust your developer profile under **Settings → General → VPN & Device Management**. Enable **Settings → Privacy & Security → Developer Mode** and restart when prompted. Open **Enzi Movies** and enter your TMDB Read Access Token.
5. Free Apple signing lasts seven days. Refresh by reinstalling with the same account and bundle identifier. To refresh from your phone, you can instead [set up SideStore](https://docs.sidestore.io/docs/installation/install) using iloader, then import the IPA in SideStore and refresh before expiry.

## Install from the Xcode ZIP

1. Unzip **EnziMovies-Xcode** on a Mac and open **EnziMovies.xcodeproj** in Xcode. Keep the adjacent **EnziMovies** folder with it.
2. In **Xcode → Settings → Accounts**, add your Apple Account. Select the blue **EnziMovies** project, then the **EnziMovies** target. Under **Signing & Capabilities**, select your Personal Team. If the bundle identifier is taken, give it a unique suffix and keep that same identifier for reinstalls.
3. Connect your unlocked iPhone and trust the Mac. Choose the phone as the run destination. If prompted, enable **Settings → Privacy & Security → Developer Mode** on the phone, restart it and confirm.
4. Press **⌘R**. If iOS asks you to trust your developer account, follow the prompt in **Settings → General → VPN & Device Management**. Launch **Enzi Movies** and enter your TMDB Read Access Token. The native app has its own library and settings, separate from Safari.
5. With free Personal Team signing, run the same project again every seven days to renew the installation. Keep the same bundle identifier and team. [Apple developer account limits](https://developer.apple.com/help/account/basics/about-your-developer-account)

## Build from the repository

With Node.js 22.12 or newer, run these commands in the repository root. The ready-to-open ZIP already includes the generated files.

```sh
npm ci --ignore-scripts
npm run build:ios
open ios/EnziMovies.xcodeproj
```

Rerun `npm run build:ios` after web or filter changes. The **iPhone build** workflow checks the navigation policy, compiles the filters, builds for iPhone without personal signing and packages the Xcode project.

## Playback and files

Native protection is always on. The web player runs without its HTML sandbox. The app rejects new windows, external URL schemes and attempts to navigate the main view away from Enzi. It allows player documents only on the hosts listed in `EnziMovies/NavigationPolicy.swift`. Some providers need additional domains or may refuse embedded playback. Select another server if a player fails. In-video ads and overlays can still appear.

Use **Files → Download file** for direct HTTPS audio or video. Open saved media in **Files → On My iPhone → Enzi Movies** or use **Open local video**. Offline downloads require a direct media file. The app does not download a provider's embedded stream.
