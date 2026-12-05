# MyMusic PWA starter

A dark, installable-style web app for iPhone Safari. It imports audio selected through the iOS Files picker (including iCloud Drive locations exposed by Files), stores imported audio blobs locally in IndexedDB, and offers search, playlists, playback, shuffle, repeat and playback speed.

## Run it

Serve this folder from an HTTPS host (or localhost during development). A service worker and installable web app require HTTPS. Open the hosted URL in Safari on iPhone, tap Share, choose Add to Home Screen, enable Open as Web App, then Add.

## Important iPhone limitations

- iOS does not let a website silently scan the whole phone. The user selects files through the Files picker.
- This is a PWA, not a signed native iOS app.
- Background playback and lock-screen/media controls can vary with iOS version and web-app state; they are not as dependable as a native AVAudioSession-based player.
- Equalizer is currently a UI preset selector, not an audio-processing equalizer. Implementing reliable EQ needs Web Audio support and testing on target iOS versions.
- Files imported into this app are copied into its browser storage; they do not modify the originals. Browser storage may be cleared by iOS under storage pressure.
- Playlist and track metadata are stored locally on this device.

## Development

No paid service is required for local development. To install the icon as a Home Screen web app, publish this folder to any free HTTPS static hosting provider. The user can also test the app locally with a development server, but a publicly hosted HTTPS URL is needed for a convenient installable PWA.