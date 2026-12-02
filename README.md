# 🤖 ClickBots PvP: Playable Prototype

A 2-minute competitive clicker built from the *ClickBots PvP* GDD. Click the enemy bot to attack, click your own bot to repair, and click the crystal to mine resources. Spend resources on Bronze, Silver and Gold upgrades from a **shared shop**: both players see the same random cards, and when anyone buys one, a new card replaces it for both, so it's a race to the upgrade. You win by destroying the enemy bot, or by having the most HP when the timer runs out.

**Modes**
- **vs CPU**: offline, with three difficulty levels.
- **Online 1v1**: one player hosts and shares a 5-letter room code or an invite link. The other player joins with it.

**Match length**: Blitz (1:00), Standard (2:00, the default) or Marathon (5:00). Pick it on the menu. In online matches the host's choice applies.

**Armor plates and crit zones:** each bot's HP is split into 5 armor plates (`CRIT_ZONE.plates`), shown as dividers on the HP bars. When your damage breaks a plate, a yellow crit zone opens for you on the enemy bot. Your next click on it is a ×3 crit and uses it up; if you don't hit it within 2.5 seconds it closes. A broken plate only comes back once its whole chunk is repaired, so hovering around one divider can't farm crits. Hitting harder breaks plates faster and earns more crits. **Targeting Matrix** (gold) adds a permanent plate to the enemy's HP bar, so its plates get smaller and break more often, and opens a crit zone for you right away. The server checks the click position, allowing about 0.3 seconds of lag.

**Held abilities:** Energy Shield, Overclock and EMP Blast (6 seconds with the enemy's auto-clickers offline) don't fire when bought. They go into your **2 ability slots** (`ABILITY_SLOTS`), and you fire them with the large buttons under your bot or keys **1–3**. With both slots full you can't buy another ability until you use one. You can see the enemy's held abilities beside their bot.

**Reading your opponent**
- **Live CPS**: next to each name, an average of clicks per second over the last 5 seconds (the CPU's too).
- **Activity bars** under the crystal: for damage, repair and mining, your column (teal) sits beside your opponent's (red). Each shows output per second over the last 10 seconds. The striped part is auto-clicker output. The taller of the two columns in a pair is full height, so you're always comparing yourself with your opponent.
- The **results screen** adds average and peak CPS for both players, plus an **HP lead graph**: above the axis (teal) you had more HP, below (red) the enemy did. Gold upgrades are pinned on the timeline (yours above, the enemy's below) so you can see what swung the match.

It's plain HTML, CSS and JS with no build step, so it runs on GitHub Pages as-is.

---

## Put it on GitHub Pages

1. Create a new **public** repository on GitHub (for example `clickbots`).
2. Upload everything in this folder to the root of the repo, including the hidden `.nojekyll` file. You can drag and drop on github.com or use git:
   ```bash
   git init && git add . && git commit -m "ClickBots prototype"
   git branch -M main
   git remote add origin https://github.com/<you>/clickbots.git
   git push -u origin main
   ```
3. In the repo, go to **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, pick `main` and `/ (root)`, then click **Save**.
4. After about a minute the game is live at `https://<you>.github.io/clickbots/`.

To test locally, open `index.html` directly for vs-CPU. For online play, serve the folder with something like `python3 -m http.server`.

---

## How the GDD's networking maps to a static site

The GDD calls for a server-authoritative model: clients send ServerRPCs, the server calculates every outcome, and the server broadcasts state. GitHub Pages can't run a server, so the **host player's browser runs the authoritative server** and the guest connects to it peer-to-peer over WebRTC (via [PeerJS](https://peerjs.com/)).

| GDD requirement | Where it lives |
|---|---|
| Clicks sent as ServerRPCs | `GameServer.rpc(pid, msg)` in `js/server.js`. Guest inputs travel as `{t:'in', m:{a:'attack'}}` |
| Server calculates damage, repair and gain | `rpc()` and `tick()` in `js/server.js` |
| Server tracks upgrades, auto-clickers, buffs and temporary effects | the player object in `newPlayer()` |
| Clients only render and send inputs | `js/ui.js` never changes game state |
| Server broadcasts state | `snapshot()` is sent 20×/sec (`TICK_MS`) |
| Your bot on the LEFT, enemy on the RIGHT, same screen for both | each client renders the snapshot from its own player's point of view |
| See each other's clicks 🔴🟢 | click events in each snapshot become green (yours) or red (opponent's) pips |
| Reset after each match | `GameServer.reset()` runs on rematch |
| Shared shop / race to the upgrade | `GameServer.offers` is one set for the match. `buy` messages carry the card's id, so if the opponent took it first the server rejects the buy (no charge) and sends a `miss` event |
| CPS and activity bars | the server records clicks and output in 0.5s buckets (`record()`, `rate()`) and sends rolling rates in each snapshot |

The same `GameServer` drives vs-CPU mode. The CPU plays through `rpc()` like a human would, so it can't cheat. Difficulty (Easy, Normal, Hard, Extreme) is set by `CPU_DIFFICULTY` in `config.js`; `cps` is the main knob. It shops by **cost/benefit**: each offered card is scored as expected HP swing over the rest of the match divided by its price, and it will save up for a better Silver or Gold card instead of buying the cheapest thing it can afford.

The server also caps each player at 20 clicks/sec (`MAX_CLICKS_PER_SEC`) to blunt macros.

---

## Tuning

All the numbers are in **`js/config.js`**: match modes, HP, per-click values, tier prices (fixed; `growth` can make them rise per purchase), the CPS and activity-bar windows, and the full upgrade pool, including the timed Shield and Overclock effects. Add an upgrade by adding one line to `UPGRADES`. To give a mode its own starting HP, add `startHp` to that mode in `MATCH_MODES`.

To check balance after a change, run the headless simulator:

```bash
node tools/balance-sim.js            # standard
node tools/balance-sim.js blitz
node tools/balance-sim.js marathon
```

It plays 200 CPU-vs-CPU matches per pairing and reports win rates, knockout rate, average match length and average CPS.

**Max HP** is 1,000 in every mode by default (a menu setting can override it; the host's choice applies online).

To keep about **75% of matches ending by knockout and 25% on time**, longer modes run a slower economy. Each mode in `MATCH_MODES` has a `priceMult` (all tier prices) and a `powerMult` (all upgrade effects; shop cards show the scaled values):

| Mode | priceMult | powerMult | Knockouts | Avg length | First upgrade |
|---|---|---|---|---|---|
| Blitz (1:00) | ×1.15 | ×0.46 | 74% | ~50s | ~10s |
| Standard (2:00) | ×2 | ×0.335 | 72% | ~102s | ~16s |
| Marathon (5:00) | ×3.5 | ×0.24 | 73% | ~248s | ~21s |

These numbers come from Normal vs Normal cost/benefit CPUs, 200+ matches each. What I learned while tuning:
- **Per-purchase price growth barely matters.** The first few purchases decide the economy.
- **Knockout rate is very sensitive to powerMult.** Change it in steps of about 0.01 and re-check.
- **Matches are calibrated for players who save for Gold.** Humans who only buy Bronze will see more time-outs.

Run experiments without editing config.js: `node tools/balance-lab.js '{"modes":["standard"],"power":0.9}' 200` (pace/power multiply on top of the config).

## Mech artwork

The mechs are images in `assets/`: `mech-blue.png` (you) and `mech-red.png` (enemy, mirrored automatically). To swap the art, replace those files with transparent PNGs of a mech facing right, about 640px tall. The paths are in `MECH_ART` in `js/config.js`. If an image fails to load, the game falls back to a drawn mech in the theme's colors. Themes tint the art slightly (for example, extra glow in Tactical HUD). Damage shows as sparks below 60% HP and smoke below 30%.

## Look

The game has one look, **Tactical HUD**: a holographic mech-combat interface on a planet's surface. It uses dark glass panels with corner brackets, cyan (you), red (enemy) and amber (resources), a monospace readout font and a slow scan sweep. The battlefield image is `assets/bg-planet.jpg`; replace it to change the scenery. It is zoomed in and aligned to the bottom so the ground sits under the mechs (zoomed further on tall phone screens; see `.arena` under "Tactical HUD battlefield" in the stylesheet). Styles are in `css/style.css` under `data-theme="hud"`. The font, Anonymous Pro (OFL), is bundled in `fonts/`.

## Fixed-size game area on desktop (fairness)

Clicking speed depends on how far the mouse travels between targets (Fitts's law). If the game stretched to fill the window, players on big monitors would have to move further between Repair, Mine, Attack and the shop. On mouse-driven devices the game area is therefore fixed at **1120×700** (`CONFIG.STAGE`). It's centered, and it never scales up.

| Monitor | Repair → Attack travel (stretched layout) | Fixed 1120×700 |
|---|---|---|
| 1366 laptop | 845px | 689px |
| 1920 monitor | 1,194px | 689px |
| 3440 ultrawide | 2,151px | 689px |

- In windows smaller than the stage, the whole game shrinks evenly, so distances and target sizes shrink together.
- Touch devices (phones and tablets) stay full-screen.
- Layout inside the game uses container-relative units (`cqw`, `cqh`, `@container game`), so it depends on the game area, not the window.
- To preview another size, add `?stage=1280x720` to the URL.
- A fixed size can't control browser zoom, OS display scaling or mouse sensitivity.

## Tutorial

New players get a 7-slide **tutorial** (`js/tutorial.js`) the first time they open the game. It covers the goal, the three click targets, the shared shop, armor plates and crit zones, held abilities, reading your opponent, and match types. It's illustrated with the game's own art. Reopen it anytime with **📖 How to play** on the menu. Navigate with Next/Back, the dots, ← → keys or swiping; Esc or Skip closes it. It doesn't pop up for people arriving on an invite or watch link, or when the URL has `?notut`. To show it again on a device, clear `cb_tutorial_seen` from localStorage. Edit the `SLIDES` list to change the text.

## Shop cooldown and supply drops

- **Shop cooldown:** after any purchase, the whole shop locks for `SHOP_COOLDOWN` (5s) for that player. A gold bar and countdown appear over the shop. At normal income a player buys every 8–15s, so this only bites when someone tries to dump a big pile of resources at once.
- **Cooldown upgrades:** each subtracts a fixed amount, down to a floor of `SHOP_COOLDOWN_MIN` (0.5s). **Quick Checkout** (Bronze) takes off 0.5s, worth about 20% more purchases during a resource dump. **Express Logistics** (Silver) takes off 1s, about 50% more. Both give roughly the same value per resource spent.
- **Supply Crate** (Silver) gives a free random **Bronze** upgrade every `GIFT_EVERY` (10s). **Supply Drop** (Gold) gives a free random **Silver** upgrade on the same timer. The clock starts at purchase, and each stack runs its own timer; the next drop counts down next to your mech. Drops never contain another drop upgrade, so they can't multiply themselves. Payback at card prices: the Crate (cost 50) earns back its price in about 25s, the Drop (cost 100) in about 20s.

## Changelog

The **📋 Changelog** button next to the build number on the menu opens the version history (`js/changelog.js`). When you publish a new build, bump the build number in `index.html` and add an entry at the top of `CHANGELOG`, with the build, date and changes. Each change is tagged NEW, BALANCE, FIX, VISUAL or ONLINE.

## Upgrades reference

**🛠 Upgrades** on the menu lists every upgrade by tier with its effect and price. Tabs switch between Blitz, Standard and Marathon, since values and prices scale per mode. Everything is read from `config.js` (`js/upgrades-list.js`), so the list stays in sync when you change numbers or add upgrades.

## Spectating

- **Watching:** anyone can watch a live online match. Enter the room code on the menu and press **Spectate**, or open a **watch link** (`…/#watch=ABCDE`). The host's lobby has a **Copy watch link** button.
- **Joining:** spectators can join before or during a match, up to 8 per room. They stay connected through rematches.
- **The view:** spectators see the whole match live, with players labelled HOST and GUEST. **⇄ Swap sides** switches which player is on the left (their shop, crit zones and abilities). The results screen names the winner.
- **No influence:** spectators can't affect the match. They send no inputs, and the host ignores anything they send.
- **Players' view:** players see "👁 N watching" under the timer.
- **Full rooms:** someone who presses **Join** on a room that already has two players is told to spectate instead.
- **Technical:** spectators connect to the host like the guest does (flagged with PeerJS `metadata: { role: 'spectate' }`). The host sends them the same snapshots, so every spectator adds upload bandwidth on the host's connection.

## Online connection problems

The join screen and lobby now report which step failed:

| Message | Meaning | Fix |
|---|---|---|
| *Room … not reachable yet, retrying* | The host's page isn't connected to matchmaking right now (usually the host switched apps). | The host returns to the game tab. The guest keeps retrying for about 30 seconds. |
| *Room … not found* | Retries ran out, or the code is wrong. | Check the code. The host should have the game open in front. |
| *Found the room, but your two networks blocked a direct connection* | Matchmaking worked, but the two browsers couldn't reach each other. This is common for phone-on-cellular vs PC-on-Wi-Fi, school or work networks, and some home routers. | Put both devices on the same Wi-Fi, or add a TURN relay (below). |
| *Timed out connecting to the host* | The host page froze partway through the handshake. | The host keeps the page in front and the guest tries again. |

### Checking the relay
- Open the game with **`?relay=1`** (e.g. `https://<you>.github.io/clickbots/?relay=1`) on both devices to force all traffic through the relay. If that connects on the same Wi-Fi, the relay works.
- In a match, the HUD shows whether you're connected **direct** or **via relay**.
- The **build number** at the bottom of the menu tells you whether GitHub Pages is serving the latest files.

### Adding a TURN relay (recommended for real playtests)

A TURN server relays game traffic when a direct connection is impossible. Several providers have free tiers. Sign up with one (for example ExpressTURN or Metered), then paste the credentials into `js/config.js`:

```js
TURN_SERVERS: [{
  urls: ['turn:YOUR_HOST:3478?transport=udp', 'turn:YOUR_HOST:3478?transport=tcp', 'turns:YOUR_HOST:443?transport=tcp'],
  username: 'YOUR_USERNAME',
  credential: 'YOUR_PASSWORD',
}],
```

Anyone can read these credentials in the page source. That's fine for a prototype; most providers let you cap usage.

### Mobile behavior
- A phone host can switch apps to send the invite (there's a **Share invite** button). The room code stays reserved, and the lobby reconnects when you come back.
- While the host's page is in the background, nobody can join. Guests keep retrying until the host returns.
- During a match, the host's page must stay in front. If it doesn't, the guest sees "⚠ waiting for host…" and is dropped after 15 seconds.

## QA hook

In the browser console, `ClickBotsDebug().server` gives you the live server object, so you can inspect or change state while you test.

## Known prototype limits

- **The host is the authority.** A host who edits the JS could cheat. A dedicated server would fix this later, and `server.js` has no DOM dependencies, so it would port to Node with little work.
- **Keep the host's tab in the foreground.** Browsers throttle timers in background tabs, which makes the game stutter for both players.
- **Some networks block peer-to-peer connections.** See "Online connection problems" above for adding a TURN relay (`CONFIG.TURN_SERVERS`).
- Online play loads PeerJS from unpkg and fonts from Google Fonts, so it needs internet access. vs-CPU works offline.

Fonts: Anonymous Pro and Orbitron (both SIL Open Font License, bundled in `fonts/` with their licence files).
