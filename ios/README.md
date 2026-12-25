# Piedmont Planner for iPhone

The app shows the same planner as the web page in [`../phone`](../phone), from files packed inside it. Around that it adds what a page can't do: a diary saved on the phone, frost alerts, a Home Screen widget, and copies you can share.

## How it gets to your iPhone

Push to the `testflight` branch. Xcode Cloud tests it, builds it and sends it to TestFlight, the same way RepSet works. Versions are 1.0.<build number>, and the "What to Test" note comes from `notes.txt`.

It isn't `main`, because `main` is the live website.

    git push origin posters:testflight

### Setting it up, once

| What | Value |
| --- | --- |
| App ID | `com.jyvisuals.piedmontplanner`, with App Groups |
| Widget App ID | `com.jyvisuals.piedmontplanner.widget`, with App Groups |
| App Group | `group.com.jyvisuals.piedmontplanner`, on both |
| App Store Connect | New iOS app, "Piedmont Planner", SKU `piedmontplanner` |
| Workflow | Starts on `testflight`. Archive for iOS, TestFlight (Internal Testing Only), then the internal group "Jon" |

Apple only lets the first workflow be made in Xcode. After that it can be changed on the App Store Connect website.

1. Clone the `testflight` branch and open `ios/PiedmontPlanner.xcodeproj` in Xcode.
2. Open the Report navigator, then the Cloud tab, and click Get Started. Pick PiedmontPlanner.
3. Edit the workflow to match the table. Xcode suggests `main`, so change it to `testflight`.
4. Grant access. GitHub asks which repos Xcode Cloud can see. Add Piedmont-Planner.
5. Choose the Piedmont Planner app that's already in App Store Connect, then start the build.

### Running it from Xcode

Plug in your iPhone and press Run. That installs "Planner Dev", with its own diary, beside the TestFlight one.

## Where things are

| Folder | What's in it |
| --- | --- |
| `../phone` | The planner: plants (`data.js`), dates and frost (`engine.js`), the best stretch inside each window (`best.js`), today's list (`today.js`), planting steps (`how.js`), pictures (`pics.js`), the start screen (`posters.js`) and the other screens (`app.js`). No build step. |
| `App` | The iPhone app: shows the planner, saves the diary, fetches weather, sets alerts |
| `Shared` | Used by the app and the widget: the saved file, the bridge to `engine.js`, the widget's drawing |
| `Widget` | The Home Screen and Lock Screen widget |
| `Tests`, `UITests` | Checks that run in a simulator on every push |
| `Config` | Names, version and permissions. Change them here, not in Xcode |
| `ci_scripts` | What Xcode Cloud runs before each TestFlight build |

New Swift files in these folders are picked up on their own. `python3 scripts/ios/project.py` rewrites the project file if a target or setting has to change, and `python3 scripts/ios/icon.py` redraws the icon.

## Rules worth keeping

- **Never reorder or remove a plant in `data.js`.** Diaries point at plants by position. Add new ones at the end.
- **Dates and frost rules live in `data.js` and `engine.js` only.** The start screen, the widget and the alerts all run those same files.
- **Weather is [Open-Meteo](https://open-meteo.com/), free for non-commercial use.** If the app ever charges money, it needs their paid plan.
