# HADMEX

A personal workout tracker that installs on your phone (PWA). English interface with full Arabic text support.

- Exercise library (870+ exercises) with photos, muscle map, instructions and a YouTube search link
- Programs and routines with sets, reps and rest times
- Live workout logging: previous values, set types (warm-up, failure, drop set), rest timer
- Estimated 1RM (Epley), personal-record medals, volume and muscle breakdown
- Progress charts, calendar, muscle heatmap and body measurements
- Works offline. All data stays on the device; back it up from Settings.

## Develop

```bash
npm install
npm run dev
```

## Credits

Exercise data and photos: [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain).

Muscle cross-check data in `src/data/wger-muscles.json` is derived from the [wger](https://wger.de) exercise database (CC-BY-SA 3.0/4.0 and CC0, by wger contributors) and is shared under CC-BY-SA 4.0.
Anatomy illustrations and muscle shapes: [js-rich-body-highlighter](https://github.com/crmapache/js-rich-body-highlighter) (MIT).
