# Piedmont Planner for iPhone

The app shows the same planner as the web page in [`../phone`](../phone), from files packed inside it. Around that it adds what a page can't do: a diary saved on the phone, frost alerts, a Home Screen widget, and copies you can share.

## Put it on your iPhone

You need a Mac with Xcode 26 or newer.

1. Get this branch: `git clone -b posters https://github.com/jyvisuals/Piedmont-Planner.git`
2. Open `ios/PiedmontPlanner.xcodeproj`.
3. In Xcode, go to Settings, then Accounts, and sign in with your Apple Account.
4. Click PiedmontPlanner at the top of the sidebar. Under Signing & Capabilities, pick your team for **PiedmontPlanner** and for **PlannerWidget**.
5. Plug in your iPhone, choose it at the top of the window, and press Run.
6. The first time, your iPhone asks you to turn on Developer Mode, and may ask you to trust the app under Settings, General, VPN & Device Management.

With a free Apple Account the app stops opening after 7 days. Press Run again and it's back, diary and all. A paid developer account ($99 a year) makes it last a year and opens up TestFlight and the App Store.

Running from Xcode installs "Planner Dev", which has its own name and its own diary. The real name is saved for TestFlight and the App Store, because a free account claims a name and can't give it back.

## Where things are

| Folder | What's in it |
| --- | --- |
| `../phone` | The planner: plants (`data.js`), dates and frost (`engine.js`), today's list (`today.js`), planting steps (`how.js`), pictures (`pics.js`), the start screen (`posters.js`) and the other screens (`app.js`). No build step. |
| `App` | The iPhone app: shows the planner, saves the diary, fetches weather, sets alerts |
| `Shared` | Used by the app and the widget: the saved file, the bridge to `engine.js`, the widget's drawing |
| `Widget` | The Home Screen and Lock Screen widget |
| `Tests`, `UITests` | Checks that run in a simulator on every push |
| `Config` | Names, version and permissions. Change them here, not in Xcode |

New Swift files in these folders are picked up on their own. `python3 scripts/ios/project.py` rewrites the project file if a target or setting has to change, and `python3 scripts/ios/icon.py` redraws the icon.

## Rules worth keeping

- **Never reorder or remove a plant in `data.js`.** Diaries point at plants by position. Add new ones at the end.
- **Dates and frost rules live in `data.js` and `engine.js` only.** The start screen, the widget and the alerts all run those same files.
- **Weather is [Open-Meteo](https://open-meteo.com/), free for non-commercial use.** If the app ever charges money, it needs their paid plan.
