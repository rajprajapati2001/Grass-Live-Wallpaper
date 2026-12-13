<div align="center">
  <img src="public/assets/mainicon/live_grass_wallpaper-logo-512_2aa1e79e.png" alt="Grass Live Logo" width="140" style="border-radius: 20%;" />
  <h2>Grass Live</h2>
</div> 

  ![LongSkyScreen](/longscreen-allgrasslivewallpaper.jpg)  
<div>
  <p>Grass Live is a modern, 60fps interactive recreation of the iconic Android 4 (Ice Cream Sandwich) Grass Live Wallpaper. Built with WebGL2 and delta-time spring physics, it brings real-time solar sky cycles, Perlin wind turbulence, customizable touch ripples, particle animations, and a modernized Android 14+ Kotlin/OpenGL ES 3.0 reference port.</p>
</div>

  <div align="center">
    <a href="#" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/npm-CB3837?style=for-the-badge&logo=npm&logoColor=FFFFFF" alt="npm badge" style="height:28px;margin:4px;vertical-align:middle;" /></a>
    <a href="#" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/React-%2361DAFB.svg?style=for-the-badge&logo=react&logoColor=white" alt="React badge" style="height:28px;margin:4px;vertical-align:middle;" /></a>
    <a href="#" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/Vite-9135FF?style=for-the-badge&logo=Vite&logoColor=FFFFFF" alt="Vite badge" style="height:28px;margin:4px;vertical-align:middle;" /></a>
    <a href="#" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/Tailwind%20CSS-%2306B6D4.svg?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS badge" style="height:28px;margin:4px;vertical-align:middle;" /></a>
    <a href="#" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/TypeScript-%233178C6.svg?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript badge" style="height:28px;margin:4px;vertical-align:middle;" /></a>
    <a href="#" target="_blank" rel="noopener noreferrer"><img src="https://img.shields.io/badge/WebGL2-990000?style=for-the-badge&logo=webgl&logoColor=white" alt="WebGL2 badge" style="height:28px;margin:4px;vertical-align:middle;" /></a>
  </div>

---

🌐 Web Live: [grasslivewallpaper.vercel.app](https://grasslivewallpaper.vercel.app/)

📱 Android APK: [Download Grass Live Wallapaer APK](https://github.com/rajprajapati2001/Grass-Live-Wallpaper/raw/refs/heads/main/android/app/build/outputs/apk/release/app-release.apk)

---

## 💻 Tech Stack
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4
- **Rendering & Physics**: WebGL2 (with Canvas2D fallback), 2D Perlin Turbulence, Delta-Time Spring-Damper Blades
- **Solar Engine**: Astronomical sunrise/sunset cycle ported from `Grass-ICS` (`SunCalculator.java` & `grass.rs`)
- **Icons**: Lucide React & classic Android 4 Launcher Dock Assets

---
![feature-shot](/feature-design-image.jpg)  

## ✨ Key Features
- **60fps Anti-Aliased Grass Mesh**: Multi-segment tapered grass ribbons rendered via indexed WebGL2 triangle strips with smooth sub-pixel edge anti-aliasing.
- **Full Day-Night Solar Cycle**: Seamless atmospheric transitions across **Night** (twinkling stars & silhouette blades), **Sunrise**, **Day**, and **Sunset**, with a live time scrubber, 12h/24h clock overlay, and custom palettes.
- **Interactive Touch Effects**: Choose between **Part & Bend**, **Ripple Wave**, **Magnetic Sway**, and **Wind Brush**, complete with expanding wavefront rings and touch burst sparks.
- **Atmospheric Particles**: Toggle between glowing **Fireflies**, wind-carried **Pollen**, **Dew** sparkles, and **Starlight** motes.
- **Mobile-First Live Preview**: Sheer translucent mobile customization sheet so you can see live grass, sky, and particle changes behind your controls in real time.
- **Android Launcher Preview & Modern Port**: Overlay a classic 5-page Android 4 dock with parallax scrolling, or inspect & copy the modernized **Android 14+ Kotlin `WallpaperService` + GLSL ES 3.0** code.

---

## 📂 System Project Structure

```
Grass-Live
├── public
│   └── assets
│       ├── logo
│       │   ├── logo-32.png
│       │   ├── logo-64.png
│       │   ├── logo-128.png
│       │   ├── logo-256.png
│       │   └── logo-512.png
│       └── mainicon
│           ├── browser_3c416b98.png
│           ├── camera_84268098.png
│           ├── live_grass_wallpaper-logo-32_e21cc591.png
│           ├── live_grass_wallpaper-logo-64_df5d865a.png
│           ├── live_grass_wallpaper-logo-128_c29203dd.png
│           ├── live_grass_wallpaper-logo-256_ee229c5e.png
│           ├── live_grass_wallpaper-logo-512_2aa1e79e.png
│           ├── messaging_46a2f3fd.png
│           ├── phone_63f6bf4b.png
│           └── s3app_d80a1b73.png
├── src
│   ├── components
│   │   ├── AndroidCodeModal.tsx
│   │   ├── AndroidLauncherOverlay.tsx
│   │   └── CustomizerPanel.tsx
│   ├── data
│   │   └── androidPortCode.ts
│   ├── engine
│   │   ├── GrassCanvas.tsx
│   │   ├── perlin.ts
│   │   ├── skyColors.ts
│   │   └── SunCalculator.ts
│   ├── types
│   │   └── wallpaper.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🚀 How to Install & Run Locally

1. Clone the repository:
```bash
git clone https://github.com/rajprajapati2001/Grass-Live.git
cd Grass-Live
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
```

5. Type-check the codebase:
```bash
npm run lint
```

---
## 🏃🏻‍♂️‍➡️ Quick Build 
 
```bash
npm run build
npx cap sync

cd android

.\gradlew.bat clean
.\gradlew.bat assembleDebug
.\gradlew.bat assembleRelease
```

on `android\app\build\outputs\apk\release\app-release.apk` get the Signed APK...

---

## 📱 Build Signed Android APK (Capacitor + Native Live Wallpaper)

The repository includes a full Capacitor 7 Android project under `android/` with a native 60fps OpenGL ES 3.0 `GrassWallpaperService` and your `AndroidSoul_keystore_file.jks` release keystore in `android/app/`.

From the repository root in PowerShell, run this single command (requires Java 17+ and Android SDK):
```powershell
npm run android:release
```

The script builds the web app, syncs Capacitor, assembles the Android release, and verifies the APK signature. If signing passwords are not configured, it prompts for them without displaying them. For password-free repeat builds, copy `android/keystore.properties.example` to `android/keystore.properties` and fill in the signing values; that local file is gitignored.

The signed APK is written to `android/app/build/outputs/apk/release/app-release.apk`.

---

## ⌨️ Controls & Shortcuts
- **Touch / Drag**: Bend blades, emit ripples, and scatter particles across the meadow
- **Space**: Send a sweeping wind gust across the grass
- **H**: Toggle Pure Wallpaper Mode (hide/show all UI controls)
- **Esc**: Close active drawer, modal, or restore hidden controls

---

## 📜 License
This project is open-source under the [MIT License](https://opensource.org/licenses/MIT), inspired by the AOSP `Grass-ICS` live wallpaper (`Apache-2.0`).

---
**Raj Prajapati**

Developed on `13th December 2026`/`Sunday`.