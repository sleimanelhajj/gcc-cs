# Saltwall

A first-person 5v5 control game set in Batroun, Lebanon. It runs in a desktop browser with a keyboard and mouse.

## Play

- **Practice** starts a match with nine bots. Hold the courtyard without an enemy in it to score. First to 90 wins, or the higher score after five minutes.
- **Play online**, then **Create a room**, opens a match for friends. Press Esc and choose Copy for the invite link, or read out the eight-character code. Your friend opens the link and presses **Join**. Bots fill the empty places.

WASD moves, the mouse looks, left click fires, right click aims, Shift walks, C crouches and Space jumps. R reloads, 1 and 2 pick a gun, Q swaps, 4 selects a grenade, B opens the store and F inspects. M shows the map, Tab shows scores and F8 changes the graphics.

Starting a match requests fullscreen and captures game keys in supporting browsers. Press **P** or **Esc** to pause. Hold Esc to leave fullscreen. When the mouse loses focus, the game pauses and releases held inputs. Use **C** to crouch in every browser. Ctrl is a second crouch key when keyboard capture is active. In a window, the browser can still use Ctrl+W to close the tab.

The host's browser runs the match, so keep that window in front. When the host leaves, the match ends. Players connect directly to each other over WebRTC, which can show them each other's network address, so play with people you trust. PeerJS Cloud introduces the players. Some strict networks need a relay, which is not included.

## Deploy

Vercel serves the ready-made `Web` folder from the **main** branch. There is no build step, backend or key.

To try it locally, run `python -m http.server 8000 --bind 127.0.0.1 --directory Web` and open http://127.0.0.1:8000. A current desktop browser with WebGL 2 and hardware acceleration is needed.

## Attribution

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. Additional data from Microsoft Global ML Building Footprints, Copernicus and DLR. The environment is a game reconstruction. See the [credits](Web/Credits.txt), the bundled license files and the [browser libraries](Web/Browser%20licenses.txt).
