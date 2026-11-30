# TouchInfo Campus

A prototype LMS that can be read by touch and by voice. The page simulates a DotPad (a 60 × 40 dot grid) and can send each screen over Bluetooth Low Energy to another device, for example a simulated DotPad running in the BlueS app on an iPad.

## What is in this folder

| File | Role |
|---|---|
| `index.html` | The page: course tree, LMS views, campus map, DotPad simulator |
| `css/style.css` | Styles (light and dark themes) |
| `js/app.js` | All the logic: sample data, tactile pictograms, routes, audio, Bluetooth |
| `README.md` | This guide |

Nothing needs to be installed to run the page itself.

## 1. Run the page on a computer

Web Bluetooth only works in **Chrome or Edge**, on a secure address (`localhost` counts as secure). Safari and Firefox do not support it.

1. Unzip the archive.
2. Open a terminal in the `touchinfo-campus` folder.
3. Start a small local server:
   - Python: `python3 -m http.server 8000`
   - or Node: `npx serve -l 8000`
4. Open `http://localhost:8000` in Chrome or Edge.

Without Bluetooth the page already works: double-clicking `index.html` is enough for the simulator, the audio and the map. Opening the file directly also let Chrome show the Bluetooth chooser in testing.

## 2. Connect the iPad with BlueS

The idea: **the iPad plays the DotPad** and **the computer sends the screens**. The iPad cannot do both, so two devices are needed.

I could not see the BlueS interface, so button names below may differ slightly. The idea stays the same.

### On the iPad (BlueS)

1. Turn Bluetooth on.
2. Open BlueS and start a **simulated device** in peripheral (server) mode.
3. Set up this service:
   - Service: `49535343-FE7D-4AE5-8FA9-9FAFD205E455`
   - A characteristic with the **Write** or **Write Without Response** property. UUID `49535343-1E4D-4BD9-BA61-23C647249616` is often read-only. If BlueS lets you add one, use `49535343-8841-43F4-A8D4-ECBE34729BB3`.
4. Give the device a simple name (for example `DotPadSim`) and start **advertising**. "Waiting for connection" alone does not prove the device is advertising.
5. **Keep BlueS open in the foreground and the iPad unlocked** during the tests. iOS stops advertising when an app goes to the background.

### On the computer (the page)

1. Open the page (step 1).
2. In the right-hand column, open **Bluetooth connection**.
3. Check the two UUIDs, already filled in. Keep the format **Readable 60×40 grid**.
4. Click **Connect**, then choose the iPad in the browser window.
5. The badge at the top changes to **Connected · device name**.
6. Click **Send screen**, then navigate: buttons 1 to 4, arrow keys, or click a row. Each screen is sent automatically.

### Navigate directly from the DotPad

There is no Audio button on the DotPad. Press and hold any of the four square buttons for about half a second to open or exit the tree menu. In the menu, the four square buttons select the matching numbered option shown on the tactile display; the left and right triangles browse additional pages. Choose **Back** to return to the previous level. The menu also contains **Feedback mode**, where you can choose Touch, Voice or Both. Outside the menu, the four square buttons remain shortcuts for Today, Courses, Week and Campus. Press **M** on the keyboard to open or close the menu.

### What you should see in BlueS

A title line, then 40 lines of 60 characters:

```
== Next class ==
............................................................
..############......##....##..##..........######..######....
..#.....#....#....####....##..##....##....##..##..##..##....
...
```

`#` is a raised dot and `.` a lowered one. It is the same picture as on the simulator. One screen is about 2.4 KB, sent in 20-byte chunks, so allow a few seconds. The **Short text** format is almost instant.

## 3. If it does not work

| Problem | Try |
|---|---|
| Chrome says "No compatible devices found" | The iPad is not visible. Check that BlueS is advertising with a name, is in the foreground, and that Bluetooth is on for both devices, a metre apart at most |
| The iPad is still not listed | Test with another app that can advertise, such as nRF Connect. If Chrome sees that one, the page and the computer are fine and the problem is in BlueS |
| "Web Bluetooth is not available" | Use Chrome or Edge, and open the page through `http://localhost:8000` |
| "Bluetooth is blocked in this window" | Open the page in a normal tab, not in an embedded preview |
| "This characteristic does not accept writes" | In BlueS, add a characteristic with the Write property |
| "Connected, but without a service and a characteristic UUID" | Fill in both UUID fields, then reconnect |
| Nothing shows in BlueS | Try the **Short text** format, then check whether BlueS shows a log, received values or hexadecimal |
| Linux | Chrome must be able to reach the system Bluetooth. If needed, enable Web Bluetooth in `chrome://flags` |

## 4. Moving to a real DotPad

The UUIDs above describe a generic serial channel. A real DotPad most likely expects the commands from its own SDK, not a raw grid of dots.

In `js/app.js`, find the `encodeFrame` function. It is the only place to replace with the SDK encoding. Everything else (navigation, pictograms, audio, routes) stays the same. Also check the real grid size in the manufacturer's documentation: the page assumes 60 × 40 dots (constants `W` and `H`).

## 5. Where to change what

| I want to... | Where |
|---|---|
| Change courses, assignments, announcements, timetable | `js/app.js`, section "Example data" (`C`, `EVENTS`, `ASGS`, `ANNS`, `MATS`) |
| Change the demo time | `NOW` in the same section |
| Draw a new pictogram | `ICONS` in `js/app.js` (12 × 12 dot grid) |
| Replace the campus map | `BUILDINGS` and `NODEPOS` in `js/app.js` (1 unit = 5 m) |
| Connect a real LMS | Replace the sample arrays with calls to its API |

Items added in the tree are kept in the browser (`localStorage`), on this device only.
