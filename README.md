# Grass Live Wallpaper

A browser recreation of the Android 4 grass live wallpaper, with a matching
Android 14+ OpenGL ES 3.0 reference app. The sky cycles through day, dusk, and
night; grass sways in the wind; tap or touch the meadow to create ripples and
floating particles.

## Web version

Serve the repository root with any static HTTP server and open its URL in a
WebGL 2-capable browser. For example:

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000`. Use the time slider to set the sky phase, or
pause the animation to hold the current scene. Run the focused interaction
tests with:

```sh
npm test
```

## Android reference app

Open the `/android` directory in Android Studio and run the `app` configuration
on an Android 14 (API 34) or newer device or emulator with OpenGL ES 3.0 support.
The app renders the same animated sky, wind-driven grass, touch ripples, and
particle bursts using Kotlin and `GLSurfaceView`.