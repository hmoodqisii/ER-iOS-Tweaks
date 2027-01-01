# Development mode 1.1.0

Research used for this pass:

- jinsb `34306/jinsb` main `f1e25e5`, `source_template/README.md`, `Script.m`, `Bridge.m`, and KeyboardStyle image loading.
- Apple Human Interface Guidelines, Accessibility: Reduce Motion should cut decorative motion. https://developer.apple.com/design/human-interface-guidelines/accessibility
- Apple Reduce Motion evaluation criteria. https://developer.apple.com/help/app-store-connect/manage-app-accessibility/reduced-motion-evaluation-criteria/
- iPhone Air portrait geometry: 420 x 912 pt, Dynamic Island about 125 x 37 pt, top 20 pt, top safe area 68 pt. https://safearea.info/iphone-air
- Pixel-art motion: ease movement and keep decorative loops optional. https://voidless.dev/tutorials/guides/animation-principles-for-sprites

Applied:

- Image load stays on `NSData.alloc().initWithBase64EncodedString:options:` plus `UIImage.imageWithData:`.
- Overlay window uses `initWithWindowScene:role:debugName:` and level `100000000`.
- `whenGone` hides the host and the root with `setHidden:`.
- Effect views are reused in Mischief Goose, Date Catch, Magic Touch, and Creator Stage.
- Image errors are logged once.
- Shared prefs: opacity, and Respect Reduce Motion, default on. No system setting is written.
- Island band uses the measured Air position. Desert and lantern art start below the top safe area.
- Icon Pinball can fade original icons only when **Fade original icons during the round** is on, and restores their alpha on stop.
- GIF previews are generated from the PNG frames.

Not done, because jinsb has no audio API and prefs are not rebuilt at runtime: sound, and live pref-schema changes without a new package version.

Device behaviour is untested.
