# TouchInfo Campus

> A prototype LMS that can be read by touch and by voice, built as part of the TouchInfo ecosystem.

TouchInfo Campus is a browser-based accessibility prototype powered by the DotPad tactile display. It simulates a DotPad (a 60 × 40 dot grid) and streams screens over Bluetooth Low Energy (BLE) to external devices, such as a simulated DotPad running in the BlueS app on an iPad.

## Project overview

While the main TouchInfo project provides general widget-level access to calendars, weather, and news, **TouchInfo Campus** tailors this multimodal experience specifically for students and educational institutions. 

It transforms LMS data (course trees, timetables, assignments, and campus maps) into tactile pictograms on a 60×40 dot grid, supported by optional audio feedback.

```text
TouchInfo Campus Web App  ->  Bluetooth Low Energy  ->  DotPad / BlueS  ->  Tactile pictograms
                                                                          |
                                                                           ->  Optional audio feedback
```

The application is structured around core accessibility principles:
- **Simple:** essential course updates and navigation trees without clutter.
- **Fast:** quick browsing via keyboard, screen readers, or direct touch controls.
- **Multimodal:** seamless integration of tactile output, screen-reader labels, and audio feedback.
- **Local-first:** runs locally out of the box with zero required installations.

## What is in this repository

| File | Role |
|---|---|
| `index.html` | The main page: course tree, LMS views, campus map, DotPad simulator |
| `css/style.css` | Styles (light and dark themes) |
| `js/app.js` | All core logic: sample data, tactile pictograms, routing, audio, Bluetooth |
| `README.md` | This guide |

## Getting started

Nothing needs to be installed to run the page itself for simulation, audio, and map exploration. However, Web Bluetooth features require a secure context (`localhost`) and a supported browser.

### 1. Run the page on a computer

Web Bluetooth only works in **Chrome or Edge** on a secure address (`localhost`). Safari and Firefox do not support Web Bluetooth APIs.

1. Clone or unzip the archive.
2. Open a terminal in the project folder.
3. Start a local server:
  - Python: `python3 -m http.server 8000`
  - or Node: `npx serve -l 8000`
4. Open `http://localhost:8000` in Chrome or Edge.

> *Note:* Double-clicking `index.html` directly works for testing the simulator, audio, and maps locally, but Chrome requires a local server (`localhost`) to enable the Bluetooth chooser.

---

### 2. Connect the iPad with BlueS

The architecture splits roles: **the iPad plays the DotPad** and **the computer sends the screens**. 

#### On the iPad (BlueS)
1. Turn Bluetooth on.
2. Open BlueS and start a **simulated device** in peripheral (server) mode.
3. Configure the service and characteristic:
  - Service UUID: `49535343-FE7D-4AE5-8FA9-9FAFD205E455`
  - Characteristic UUID: `49525243-1E4D-4BD9-BA61-23C647249616` (with **Write** or **Write Without Response** property).
4. Give the device a simple name (e.g., `DotPadSim`) and start **advertising**. (Ensure it actively shows advertising status).
5. **Keep BlueS open in the foreground and the iPad unlocked** during testing, as iOS halts advertising when apps enter the background.

#### On the computer (TouchInfo Campus)
1. Open the page via `http://localhost:8000`.
2. Under the DotPad simulator, open **Bluetooth connection**.
3. Verify the pre-filled service and characteristic UUIDs. Keep the format as **Readable 60×40 grid**.
4. Click **Connect**, then choose your iPad device in the browser prompt.
5. The status badge at the top updates to **Connected · device name**.
6. Click **Send screen** and navigate using the interface buttons or arrow keys to stream screens automatically.

---

## Navigation & Controls

### Direct DotPad navigation
Press and hold any of the four square buttons for about half a second to open or exit the tree menu. 
- **In the menu:** The four square buttons select numbered options shown on the tactile display; left and right triangles browse additional pages. Choose **Back** to return to the previous level or access **Feedback mode** (Touch, Voice, or Both).
- **Outside the menu:** The four square buttons act as quick shortcuts for **Today**, **Courses**, **Week**, and **Campus**. 
- Press **M** on the keyboard to toggle the menu open or closed.

### Keyboard and screen-reader access
- Use **Skip to DotPad controls** to jump directly to the tactile display interface.
- **Up / Down arrows:** Move between visible tree items.
- **Right arrow:** Expand or enter a branch.
- **Left arrow:** Collapse a branch or return to its parent.
- **Home / End:** Jump to the first or last item.
- The tactile canvas includes dynamic ARIA labels corresponding to its current title and text description.

### Payload structure in BlueS
The default payload sent over BLE is a 40-line by 60-character ASCII grid:
```text
== Next class ==
............................................................
..############......##....##..##..........######..######....
..#.....#....#....####....##..##....##....##..##..##..##....
...
```
`#` represents a raised dot and `.` a lowered one. A full screen is approximately 2.4 KB, transmitted in 20-byte chunks. 

---

## Troubleshooting

| Problem | Solution |
|---|---|
| Chrome says "No compatible devices found" | Ensure BlueS is actively advertising with a name, is in the foreground, Bluetooth is enabled on both devices, and they are within 1 meter of each other. |
| The iPad is still not listed | Test with a diagnostic app like *nRF Connect*. If Chrome detects that app, the web page and computer are operating correctly and the issue is in BlueS. |
| "Web Bluetooth is not available" | Use Chrome or Edge and ensure you accessed the app via `http://localhost:8000` rather than `file://`. |
| "Bluetooth is blocked in this window" | Open the page in a normal browser tab rather than an embedded preview pane. |
| "This characteristic does not accept writes" | In BlueS, verify that the characteristic includes the **Write** property. |
| "Connected, but without service/characteristic UUID" | Fill in both UUID fields explicitly before attempting to reconnect. |
| Nothing renders in BlueS | Try switching to the **Short text** format or inspect BlueS logs for received hex/ASCII values. |
| Linux Bluetooth issues | Ensure Chrome has permission to access system Bluetooth (you may need to enable Web Bluetooth flags in `chrome://flags`). |

---

## Customization & Extension

| I want to... | Where to look |
|---|---|
| Change courses, assignments, announcements, or timetables | `js/app.js`, section **Example data** (`C`, `EVENTS`, `ASGS`, `ANNS`, `MATS`) |
| Modify the demo time | `NOW` variable in `js/app.js` |
| Draw a new pictogram | `ICONS` in `js/app.js` (defined on a 12 × 12 dot grid) |
| Replace the campus map | `BUILDINGS` and `NODEPOS` in `js/app.js` (1 unit = 5 m) |
| Integrate with a real LMS backend | Replace the sample arrays with live API endpoint calls |

*Note: Items added dynamically to the tree are saved locally in the browser (`localStorage`) for your current session.*

---

## Accessibility Guidelines

- Display only information that can be comprehended rapidly through touch.
- Use large, consistent, and recognizable tactile pictograms.
- Supplement tactile feedback with optional audio and screen reader support without forcing audio playback.
- Respect user privacy by securing LMS and calendar data transmissions.

## Roadmap & Status

TouchInfo Campus is currently an active prototype demonstrating tactile LMS integration. 

- [x] Web-based DotPad simulator (60×40 grid)
- [x] Web Bluetooth Low Energy integration
- [x] Course tree, timetable, assignment, and campus map views
- [x] Multimodal audio feedback and keyboard/screen reader navigation
- [ ] Integration with live university LMS APIs

## Team

Developed alongside the core **TouchInfo** ecosystem:
- [Lyanh Renkin](https://github.com/renlahh)
- [Evangéline Vuchot](https://github.com/EvangelineVuchot)
- [Loane Gosselin](https://github.com/Loanegosselin)