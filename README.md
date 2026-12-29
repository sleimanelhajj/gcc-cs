# GCC CS

A first-person 5v5 control game in Batroun, Lebanon. Desktop keyboard and mouse required.

## Deploy the browser test

Import this repository into Vercel using the **main** branch and the repository root. Leave the framework as **Other**. The included vercel.json serves the ready-to-run Web folder. No npm installation, backend, credentials or build command is needed.

For a local smoke test run `python -m http.server 8000 --bind 127.0.0.1 --directory Web` and open http://127.0.0.1:8000. Opening the HTML file directly will fail. Use a current desktop browser with WebGL 2 and hardware acceleration enabled.

## Test a round

- Choose **Practice** to start a 5v5 game with nine bots. Your side must occupy the courtyard uncontested to capture it and score. First to 90 or the higher score after five minutes wins.
- Choose **Play online** and **Create room** to host. Press Esc to copy your invite or share the eight-character code with friends. Open the invite and choose **Join** on a second PC. The other side fills first and bots cover empty slots.
- Use the same deployed browser build for all players. Keep the host window active. Leaving as host ends the session. This is private peer-hosted testing, with no dedicated server or anti-cheat service. Use trusted players. PeerJS Cloud handles signaling and the browsers communicate over WebRTC. Direct connections can expose peers' network addresses. Restricted networks may need a TURN relay, which is not included.
- **Explore** opens the full old town and waterfront. Press F to switch between walking and flight, M to travel and T for lighting.

WASD moves, mouse looks, left click fires, right click aims, Shift walks quietly, Ctrl crouches, Space jumps, R reloads, 1 and 2 select weapons, Q swaps, F inspects, M shows the plan, Tab shows the scoreboard, Esc opens the menu and F8 changes rendering quality. If a browser releases the cursor, click back inside the game.

## Attribution

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. Additional data from Microsoft Global ML Building Footprints, Copernicus and DLR. The environment is a game reconstruction. See [credits](Web/Credits.txt), the bundled license files and [browser libraries](Web/Browser%20licenses.txt).

Browser rendering uses Godot 4.8 WebGL 2. Windows uses Forward+ and a separate LAN transport. Browser players and Windows LAN clients play in different sessions.

