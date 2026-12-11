# BillCraft — Google AdMob (Android) & Google AdSense (Web) Setup

This app is wired for both **Android (AdMob)** and **Web (AdSense)** without printing ads onto customer PDFs or PNG exports.

## 1. Android APK with Google AdMob
Your AdMob Banner Ad Unit ID (`ca-app-pub-7247955699524845/1072832411`) is configured as the default in `src/utils/ads.ts` and `.env.example`, and `public/app-ads.txt` is already included for `pub-7247955699524845`.

To package as an Android APK:
```bash
npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor-community/admob
npx cap add android
npx cap sync android
```

Then open `android/app/src/main/AndroidManifest.xml` and add your AdMob App ID inside `<application>`:
```xml
<meta-data
    android:name="com.google.android.gms.ads.APPLICATION_ID"
    android:value="ca-app-pub-7247955699524845~YOUR_APP_ID" />
```
*(Replace `YOUR_APP_ID` with the 10-digit App ID from your AdMob dashboard—note that `/` is for the Ad Unit ID while `~` is for the App ID.)*

Finally, build the APK in Android Studio (`npx cap open android`).

## 2. Web Browser with Google AdSense
`public/ads.txt` is already included for `pub-7247955699524845`.
To show ads in the web version:
1. Add your site in Google AdSense and create a Display Ad Unit.
2. Set these environment variables (or in `.env`):
   - `VITE_ADSENSE_CLIENT_ID="ca-pub-7247955699524845"`
   - `VITE_ADSENSE_SLOT_ID="YOUR_10_DIGIT_SLOT_ID"`
3. Rebuild (`npm run build`).
