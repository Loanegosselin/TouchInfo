# TouchInfo Campus

A prototype LMS that can be read by touch and by voice. The page simulates a DotPad (a 60 × 40 dot grid) and can send each screen over Bluetooth Low Energy to another device, for example a simulated DotPad running in the BlueS app on an iPad.

## What is in this folder

| File | Role |
|---|---|
| `index.html` | The page: course tree, LMS views, campus map, DotPad simulator |
| `css/style.css` | Styles (light and dark themes) |
| `js/app.js` | LMS data mapping, tactile pictograms, routes, audio, Bluetooth and Android notifications |
| `server/relay.js` | Local Node.js relay for Hanyang HY-ON, Android and the web page |
| `android-companion/` | Android app that forwards permitted phone notifications to the relay |
| `README.md` | This guide |

The web page itself is static. The notification relay needs Node.js; building the Android companion needs Android Studio and the Android SDK.

The **Weather** module uses live forecasts from Open-Meteo (no API key required). It requests the browser's location when available; if location access is unavailable or declined, it uses Ansan as the default. The computer needs an Internet connection. If the forecast cannot load, the page shows the error and offers a retry.

## 1. Run the page on a computer

Web Bluetooth only works in **Chrome or Edge**, on a secure address (`localhost` counts as secure). Safari and Firefox do not support it.

1. Unzip the archive.
2. Open a terminal in the `touchinfo-campus` folder.
3. Start a small local server:
   - Python: `python3 -m http.server 8000`
   - or Node: `npx serve -l 8000`
4. Open `http://localhost:8000` in Chrome or Edge.

Without Bluetooth the page already works: opening `index.html` directly is enough for the simulator, the audio and the map. Use the local server for Bluetooth.

## 2. Connect Hanyang HY-ON

HY-ON exposes the Canvas Open API at `https://learning.hanyang.ac.kr`. The page keeps its existing course, assignment, announcement and weekly-calendar views; the local Node relay calls the API so the access token never enters browser code.

1. In HY-ON account settings, create an access token under **Approved Integrations** (`승인된 통합` → `새 액세스 토큰`). Copy it once and keep it private.
2. In PowerShell, from the project root, enter the token securely and start the relay:

   ```powershell
   $secureToken = Read-Host "HY-ON access token" -AsSecureString
   $env:CANVAS_ACCESS_TOKEN = (New-Object System.Net.NetworkCredential("", $secureToken)).Password
   npm run relay
   ```

   The default API URL is `https://learning.hanyang.ac.kr`. If Hanyang gives you a different Canvas instance URL, set `CANVAS_BASE_URL` in the same PowerShell window before starting the relay. The token exists only in that shell's environment; close the window when finished. Do not put it in source control or send it in chat.
3. Keep the relay running and open the web page at `http://localhost:8000`. The page syncs HY-ON when it opens; reload it to sync again.

Courses, assignments, announcements and course-module materials are loaded from HY-ON. The Week view shows assignment deadlines, class events from the Canvas calendar, and your optional local timetable in `server/.class-schedule.json`. That timetable file is ignored by Git so personal schedule details are not committed. If synchronization fails, the page displays the API error instead of substituting sample course data. Revoke the access token in HY-ON settings when it is no longer needed.

To adjust a local timetable, edit `server/.class-schedule.json` using weekday numbers Monday `0` to Friday `4`, `HH:mm` start/end times, the HY-ON course code, room, and type (`lecture`, `lab` or `exam`). The relay reads this file whenever the page synchronizes.

## 3. Receive Android phone notifications

The Node relay and Android companion are included in this project. Keep the page server running in one terminal, then open a second PowerShell terminal in the project root and start the relay:

```powershell
Set-Location D:\ING3\ERICA\touchinfo-campus
npm run relay
```

The relay prints its phone URL and a private token. It stores the token in `server/.relay-token`, which is ignored by Git. In Android Studio, open this project's `android-companion/` folder and run **TouchInfo Companion** on the Android phone (or build it with `.\gradlew.bat assembleDebug` from that folder). Enter the relay URL (`http://<PC-Wi-Fi-IP>:8787`, not `localhost`) and the token, then save. Grant **Notification access** to TouchInfo Companion and use its test button. The app's **Listener status** also reports whether Android connected the listener, skipped a filtered notification, or accepted/rejected the relay request; it never shows notification text.

Keep the phone and PC on the same trusted Wi-Fi network and allow Node through the Windows firewall for private networks if prompted. Do not expose relay port `8787` to the Internet: phone notification contents travel over local HTTP.

The page's **Phone notifications** section loads the relay's recent queue. A new notification is shown immediately on the DotPad and kept in the queue, where the left/right buttons browse older/newer items. The relay keeps up to 30 notifications in memory; restarting it clears the queue. The Android companion forwards normal phone notifications except ongoing notifications and its own; its notification-access permission can expose private message content.

This companion supports Android, not iOS. The iPad's BlueS simulator remains connected to the page over BLE as before.

## 4. Connect the iPad with BlueS

The idea: **BlueS on the iPad acts as a BLE peripheral (GATT server)** and **the page on the computer acts as the BLE central and sends screens**. Two devices are needed. BlueS must support peripheral mode, advertise a service, and expose a writable characteristic; if it only connects to physical DotPads, it cannot receive a connection from this page.

I cannot confirm the exact BlueS controls or its custom GATT protocol from this project. The UUIDs below are the standard DotPad UART defaults, not guaranteed BlueS UUIDs. If BlueS shows different service and characteristic UUIDs, enter those in the page.

### On the iPad (BlueS)

1. Turn Bluetooth on.
2. Open BlueS and start a **simulated device** in peripheral (server) mode, then enable advertising.
3. If BlueS lets you configure a generic GATT service, use:
   - Service: `49535343-FE7D-4AE5-8FA9-9FAFD205E455`
   - Write characteristic (RX): `49535343-8841-43F4-A8D4-ECBE34729BB3`, with **Write** or **Write Without Response** enabled.
   - The related `49535343-1E4D-4BD9-BA61-23C647249616` characteristic is commonly used for notifications, not writes.
4. Give the device a simple name (for example `DotPadSim`) if BlueS allows it. "Waiting for connection" alone does not prove the device is advertising.
5. **Keep BlueS open in the foreground and the iPad unlocked** during the tests. iOS stops advertising when an app goes to the background.

### On the computer (the page)

1. Open the page (step 1).
2. Under the DotPad, open **Bluetooth connection**.
3. Confirm the service and writable-characteristic UUIDs match BlueS. The prefilled values are the standard DotPad UART UUIDs. Keep **DotPad 320 protocol** selected.
4. Click **Connect**, then choose the iPad in the browser window.
5. The badge at the top changes to **Connected · device name**.
6. Click **Send screen**. If it arrives, navigate with buttons 1 to 4, arrow keys, or click a row; each subsequent screen is sent automatically.

### Navigate directly from the DotPad

There is no Audio button on the DotPad. Press and hold any of the four square buttons for 3 seconds to open or exit the tree menu. In the menu, the four square buttons select the matching numbered option shown on the tactile display; the left and right triangles browse additional pages. Choose **Back** to return to the previous level. The menu also contains **Feedback mode**, where you can choose Touch, Voice or Both. Outside the menu, the four square buttons remain shortcuts for Today, Courses, Week and Campus. Press **M** on the keyboard to open or close the menu.

With BlueS connected, its left/right DotPad panning buttons move to the previous/next screen. The four center buttons act as shortcuts for Today, Courses, Week and Campus; while the navigation menu is open, they select its numbered entries instead. These controls are received as Bluetooth notifications, and every changed screen is sent back to the DotPad automatically.

### Data sent to BlueS

The default is the DotPad 320 display protocol, not printable text: one blank 20-cell braille line and 10 graphic-line packets. The simulator's 60×40 dot image is packed into the DotPad's 30×10 graphic area (each graphic cell carries eight dot bits). Packets use the `AA 55` header, display-line command and checksum, and each complete packet is sent in one BLE write so BlueS can recognize its frame boundary. If the negotiated BLE write size is too small, the page reports the write error instead of splitting a packet.

The **Short text**, **Readable grid** and **Binary** modes are diagnostics for generic BLE UART services; they are not DotPad display commands. If BlueS connects but still does not update with **DotPad 320 protocol**, check that its writable characteristic accepts the DotPad UART protocol.

## 5. If it does not work

| Problem | Try |
|---|---|
| The Bluetooth chooser is empty / "No device chosen" | The page searches for the configured service UUID or a device name starting with `DotPad`. Confirm BlueS still advertises `DotPad_320` and service `49535343-FE7D-4AE5-8FA9-9FAFD205E455`; keep the app open and retry nearby |
| The iPad is still not listed | Check with a BLE scanner whether BlueS is advertising. If the scanner cannot see it, the issue is BlueS/device advertising, not the page UUID fields |
| "Web Bluetooth is not available" | Use Chrome or Edge, and open the page through `http://localhost:8000` |
| "Bluetooth is blocked in this window" | Open the page in a normal tab, not in an embedded preview |
| "Service ... was not found" | The chosen device is connected, but the service UUID differs or is not exposed. Check BlueS's GATT configuration and enter its service UUID |
| "No writable characteristic" | In BlueS, enable Write or Write Without Response on a characteristic and enter that UUID |
| Device connects but does not display dots | Keep **DotPad 320 protocol** selected. The other formats are diagnostic only. Check that the selected characteristic is writable and that BlueS supports DotPad display packets |
| BlueS shows received bytes but no dots | It may be showing raw UART traffic rather than decoding DotPad commands; confirm its DotPad 320 protocol mode |
| Linux | Chrome must be able to reach the system Bluetooth. If needed, enable Web Bluetooth in `chrome://flags` |

## 6. DotPad payload format

The current default is the DotPad 320 binary display protocol. The BLE defaults in `js/app.js` are for the standard DotPad UART profile; BlueS may use different UUIDs or protocol details. UUID changes alone cannot convert the data format. Update `encodeDotPadFrame` if BlueS expects a different frame layout.

Also check the real grid size in the manufacturer's documentation: the page assumes 60 × 40 dots (constants `W` and `H`).

## 7. Where to change what

| I want to... | Where |
|---|---|
| Connect or resync HY-ON | Set `CANVAS_ACCESS_TOKEN` for `server/relay.js`; use **Sync Hanyang LMS** in the page |
| Draw a new pictogram | `ICONS` in `js/app.js` (12 × 12 dot grid) |
| Replace the campus map | `BUILDINGS` and `NODEPOS` in `js/app.js` (1 unit = 5 m) |

Items added in the tree are kept in the browser (`localStorage`), on this device only.
