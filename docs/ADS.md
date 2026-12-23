# Ads

Off by default, in the app and on the server. **This version contains no advertising SDK**, so no ad can appear and the Play declaration "contains ads" is *No*.

`apps/mobile/src/ads` holds the policy, separate from the rest of the app: a placement is shown only if ads are enabled, the placement is enabled, a provider is installed, the screen is not protected, no recitation is playing and no prayer is close. The home, Quran, recitation, khatma, adhkar, prayer, adhan, Ramadan and Qibla screens are protected in code and cannot be opened to ads from the panel. Unit tests cover this.

To add AdMob later:

1. Create the AdMob account, apps and ad units.
2. `npx expo install react-native-google-mobile-ads`, and add its config plugin with your two **app** IDs.
3. Implement the provider interface in `src/ads` (banner, native, interstitial, rewarded). While `testMode` is on use only Google's public test unit IDs.
4. Show Google's UMP consent form before the first request, and App Tracking Transparency on iOS.
5. Update the privacy policy, Data safety form, "contains ads" and App Privacy answers.
6. Open-Meteo's free service is for non-commercial use: get a paid key, or another provider, before showing ads.
7. Enter the unit IDs in the panel, test with `testMode`, then turn on the placements.
