# DEMO-LOGISTICS — getting the iPhone onto the projector (Fri Dec 4, 10:10 AM)

Companion to `DEMO-SKIT.md` (the words and the hands). This file is the AV plan: how the phone's
screen reaches the classroom projector, how the phone reaches the app, what to do when either breaks,
and the T-24h / T-1h / T-10min checklists.

**Setup in one line:** the **iPhone** opens the public hosted app in Safari over any internet
connection (cellular is fine); its screen is **mirrored to the laptop over a USB cable with QuickTime
Player**; the laptop goes to the **projector over HDMI**. The laptop dev server is the fallback.

**Verification note.** Items marked **[verified]** were checked against Apple's support pages or
first-hand reports on 2026-12-02 (sources at the bottom). Items marked **[unverified — test Thu]** are
from experience/common knowledge and must be confirmed at Thursday's rehearsal on the real devices.

---

## 1. Mirroring options compared

| | (a) **Wired: USB cable + QuickTime Player** | (b) **AirPlay to Mac** (macOS AirPlay Receiver) | (c) **Pre-recorded screen recording** | (d) iPhone Mirroring app (macOS Sequoia+) |
|---|---|---|---|---|
| How | Plug the iPhone into the Mac. QuickTime Player → **File → New Movie Recording** → click the ▾ next to the record button → pick the **iPhone** as the camera. The live preview *is* the mirror; you never press record. **[verified]** | Mac: **System Settings → General → AirDrop & Handoff → AirPlay Receiver** on. iPhone: Control Center → Screen Mirroring → pick the Mac. Needs Wi-Fi + Bluetooth on both and the same Apple ID (or "Everyone"). **[verified]** | Record a clean run on Thursday; play it full-screen from the laptop, Vlad narrates live. | Mac shows a window of the iPhone and you drive it *from the Mac*. |
| Needs a network? | **No** for the mirror itself. (The app uses the hosted URL, or the laptop fallback — §3.) | **Yes** — device-to-device discovery (Bonjour/mDNS) on the same network. | No. | Same Wi-Fi + Bluetooth, same Apple ID. |
| Works on campus Wi-Fi? | Not relevant — no Wi-Fi in the mirror path. | **Often not.** University networks isolate clients, which blocks AirPlay discovery; reported failing even when the Mac is on the iPhone's Personal Hotspot. **[verified — forum reports]** | Yes. | Same isolation problem as AirPlay. |
| Latency / quality | Low latency, sharp; shows a clean status bar (full battery, 9:41-style time) while connected. **[unverified — test Thu]** | Fine when it connects; can stutter on busy Wi-Fi. | Perfect picture, zero interactivity. | Fine, but… |
| Camera (QR scan) on stage? | **Yes** — you hold the real phone. | Yes. | No — it's a video. | **No** — the phone must be locked/nearby and is driven from the Mac; camera apps don't work in the mirrored window. **[unverified — but rules it out either way: the skit needs the phone in Forest's hand]** |
| Risks | Phone must stay within cable length of the laptop (bring a **2 m** cable). Rotating the phone can error the capture — keep portrait. "Trust This Computer" prompt on first connect. | Discovery failures you can't fix from the stage. | Loses the "live" credibility the prof's advice is built on; only a fallback. | Not fit for a hand-held demo. |
| Verdict | **PRIMARY** | Not a backup we can rely on in a classroom — try it only if (a) fails *and* (c) isn't ready, which should never be the case. | **BACKUP** | Rejected. |

**Recommendation:** **(a) wired QuickTime as primary, (c) pre-recorded video as the backup**, with the
video already open in a second window on the laptop before the talk starts. Don't plan around (b).

### Doing (a) step by step **[verified for the QuickTime steps; the rest unverified — test Thu]**

1. Connect the iPhone to the MacBook with a data-capable USB-C (or Lightning) cable. Unlock the phone;
   tap **Trust** if asked, enter the phone passcode. (Charging-only cables show nothing in QuickTime.)
2. On the Mac: open **QuickTime Player** → **File → New Movie Recording**.
3. Click the small **▾** beside the red record button → under **Camera**, choose the iPhone. (If it's
   missing: unplug/replug, unlock the phone, wait 5 s, open the ▾ menu again.) Leave **Microphone** on
   the Mac's mic, or pick the iPhone to pass the phone's scan beep through the room speakers if the room
   has them; set the QuickTime volume slider above zero if you do. **[unverified — test Thu]**
4. **View → Enter Full Screen** (⌃⌘F). The phone appears portrait with black bars — that's expected.
5. **Never press record.** The preview is the mirror. (Recording is only for making the backup video.)
6. Switching slides ⇄ phone on stage is **⌘-Tab** between PowerPoint/Keynote and QuickTime (both
   full-screen). Rehearse that switch with the laptop operator — it's the one thing that isn't the
   phone.

### Display settings on the Mac

- **Mirror the displays** (System Settings → Displays → the projector → Use as: **Mirror for Built-in
  Display**) so whatever is on the laptop lid is on the projector. Presenter view is not worth the risk
  of the wrong window landing on the big screen. Speaker notes go on paper.
- Set the projector resolution the room gives you; if text on the phone mirror looks small from the
  back row, QuickTime full-screen on a 1080p projector shows the phone ~1080 px tall — fine for the
  front half of a lecture room, and the skit never relies on reading body text. **[unverified — test Thu]**

---

## 2. Projector and cables

- The MacBook needs **USB-C → HDMI** (bring the team's own adapter *and* a spare; don't count on the
  room's). Rotman classrooms normally have an HDMI input on the lectern panel — **confirm in the room
  on Thursday if you can get in, otherwise at T-1h.**
- Two USB-C ports are in use at once: HDMI adapter + iPhone cable. Check the MacBook has them free
  (unplug the power adapter if it's a 2-port machine and the battery is >70 %; otherwise use a hub
  tested beforehand).
- **2 m iPhone cable** so Forest can stand a step away from the lectern.
- Laptop power adapter plugged in (2-port machines: charged to 100 % instead).
- Backup laptop (another teammate's) with the slides PDF and the backup video on it, in case the
  MacBook dies.

---

## 3. How the phone reaches the app when campus Wi-Fi blocks device-to-device traffic

### Hosted option (now live)

Open https://rsm459-pc-optimum-fridge.vercel.app on the phone over any internet connection
(cellular is fine). This is the primary option: no dev server, hotspot, or self-signed certificate
is needed. Wired QuickTime mirroring to the laptop/projector is unchanged (§1).

Pre-demo: open the link on the phone, triple-tap the footer, pick **Class demo** once the dataset
picker is merged, then tap **Reset demo** (until then, use plain **Reset demo**). All data lives in
the visitor's own browser (IndexedDB), so each phone has its own demo copy. Use mock data only.
Use the main URL above: per-deployment and PR-preview URLs require a Vercel login. Every push to
`main` redeploys the hosted app automatically.

### Laptop dev-server fallback

If the hosted option is unavailable, keep the laptop dev server as the fallback:

The app is served from the laptop's Vite dev server (`cd app && npm run dev:phone` → HTTPS, `--host`).
On campus Wi-Fi the phone usually **cannot** reach another client's IP (client isolation), so:

**Use the iPhone's Personal Hotspot and put the laptop on it.**

1. iPhone: Settings → **Personal Hotspot** → Allow Others to Join. Note the Wi-Fi password.
2. MacBook: join the iPhone's hotspot network (the laptop needs no internet for the demo; the dev
   server is local).
3. MacBook terminal:
   ```bash
   cd app
   ipconfig getifaddr en0      # the laptop's address on the hotspot, typically 172.20.10.x
   npm run dev:phone           # prints  ➜ Network: https://172.20.10.x:5173/
   ```
   `en0` is the Wi-Fi interface on most MacBooks; if it prints nothing, try `en1`, or just read the
   `Network:` line Vite prints.
4. iPhone Safari: open `https://<that-ip>:5173/`. The certificate is self-signed, so Safari warns
   once: **Show Details → visit this website** (accept). Then allow the **camera** when Checkout asks
   (or pre-set Settings → Safari → Camera → Allow). Camera access needs this HTTPS secure context —
   plain HTTP would silently fall back to tap-to-add (`app/README.md`, "On a phone, same Wi-Fi").
5. Accept the macOS firewall prompt ("Do you want the application node to accept incoming network
   connections?") → **Allow**, or the phone will time out.

**Caveats.**
- The laptop's hotspot IP **can change between hotspot sessions**. Re-check at T-10min and retype the
  URL if it moved; keep the URL in the phone's Notes to paste. For the same reason, don't rely on a
  Home Screen bookmark unless you re-add it after the final IP check. **[unverified — test Thu]**
- Personal Hotspot needs the phone to have a cellular plan; it works without mobile data coverage for
  the local link, but turn **Low Data Mode off**. **[unverified — test Thu]**
- Once the app is loaded, a dropped connection does **not** kill the demo: the app is local-first (all
  state in the phone's IndexedDB). Just **don't reload** the page mid-demo.
- **USB tethering instead of Wi-Fi hotspot:** with the phone already plugged in for QuickTime, Personal
  Hotspot over USB gives the Mac an "iPhone USB" network interface, which *might* let the phone reach
  the laptop with no Wi-Fi at all (one cable for mirror + network). Attractive, **[unverified — test
  Thu]**; if it works, prefer it and note the interface's IP (`ipconfig getifaddr en5` or whatever
  `ifconfig` shows for the iPhone USB interface).
- The hosted option above removes these local-network requirements; keep this fallback tested in
  case the hosted app cannot be reached on demo day.

---

## 4. The backup video (option c)

- Record it **Thursday after the build is frozen**, from a clean Reset on the Class demo preset,
  following `DEMO-SKIT.md` beat for beat **at the real pace** (Vlad will narrate over it live, so the
  taps must land where his lines expect them). Two ways:
  - **QuickTime** (same wired setup as §1): press record this time; stop; **File → Export As → 1080p**.
    Cleanest picture, sanitized status bar. **[unverified — test Thu]**
  - **On the phone**: Control Center → Screen Recording; AirDrop the file to the Mac.
- Save as `demo-backup.mp4` on the laptop desktop **and** on a USB stick **and** in the team's shared
  drive; open it in QuickTime (second window) before the talk so switching to it is one ⌘-Tab.
- Scrub to 0:00 and pause. Mute the video's audio — Vlad narrates.
- Do **not** embed it in the PDF deck (PDF can't play it); if the team presents from PowerPoint/Keynote,
  embedding a copy on a hidden slide after slide 8 is a reasonable third copy.

---

## 5. Phone settings for stage (Forest's iPhone)

Set at T-1h, re-check at T-10min:

- **Focus → Do Not Disturb** on (also silences calls; no banners over the demo). Allow nothing.
- **Settings → Display & Brightness → Auto-Lock → Never.** (Set it back to 2 min on Friday afternoon.)
- **Brightness** to max; **True Tone / Night Shift off** so colours match the slides.
- **Low Power Mode off** (it throttles animations — the confetti and count-ups).
- **Battery ≥ 80 %** (the USB cable charges it during the demo anyway).
- **Ring/silent switch**: ring, volume ~70 % so the scan beep is audible from the front rows (QuickTime
  doesn't pass audio unless you set it to — §1 step 3).
- **Safari:** close every other tab; one tab with the app. Clear nothing (the app's data lives in that
  origin's IndexedDB — clearing website data wipes it; Reset re-seeds, so it's recoverable, but don't).
- **Text size**: leave the system default (the app lays out for a 390-px-wide phone); if rehearsal shows
  the mirror is hard to read, try Safari's **Aa → 110–125 %** and check nothing wraps badly.
  **[unverified — test Thu]**
- **Notifications**: DND handles them; also toggle off **Settings → Notifications → Show Previews**
  while connected, in case a Focus exception slips through.
- **Keep portrait** (Control Center → Portrait Orientation Lock on).
- Camera permission for the site already granted (§3 step 4).
- For the dev-server fallback only: hotspot on, "Allow Others to Join" on, **Maximize Compatibility** on if the Mac can't see the hotspot.

Laptop hygiene (it's on the projector too): **Mac Focus / Do Not Disturb on**, Slack/Messages/Mail
quit, desktop clean, menu bar clock fine, **System Settings → Lock Screen → turn display off: Never**
(for the duration; or run `caffeinate -d` in a spare terminal), screen saver off, sound output to the
room system if the room has one.

---

## 6. Checklists

### T-24h — Thursday Dec 3 (right after the 10 AM meeting; the build is frozen tonight)

- [ ] **Test the full chain end to end on the real devices:** phone opens https://rsm459-pc-optimum-fridge.vercel.app → camera scans a sticker → QuickTime mirror full-screen → HDMI to *any* external display/TV. Also test the hotspot/dev-server fallback (§3), including accepting its self-signed certificate.
- [ ] Try **USB tethering** instead of Wi-Fi hotspot (§3 caveat); if it works, make it the plan and write the IP here: `__________`.
- [ ] Rehearse the **⌘-Tab switch** slides ⇄ QuickTime with the laptop operator (Rex, TBC) three times.
- [ ] **Record the backup video** (§4); save three copies; open it and test the switch to it.
- [ ] Run `DEMO-SKIT.md` three times, timed; fill in [RECIPE] / [RECIPE 2].
- [ ] Print the sticker sheet (`/#/stickers`), build the board, test every sticker under fluorescent light.
- [ ] Charge: MacBook, iPhone, spare power bank. Pack: 2 m iPhone cable, USB-C→HDMI ×2, hub, power adapters, USB stick with the video + PDFs, printed script + speaker notes.
- [ ] Decide **mirrored displays** vs presenter view (recommendation: mirrored) and set it so it sticks.
- [ ] If possible, get into the classroom and plug into the lectern HDMI once.
- [ ] Open the public hosted link on the demo phone; triple-tap footer → **Class demo** (once merged) → **Reset demo**.
- [ ] Export both PDFs (report + slides) by evening — `PLAN.md`'s deadline is **9:00 AM Friday**.

### T-1h — Friday ~9:10 AM (PDFs are submitted; class starts before Team 6's 10:10 slot)

- [ ] Phone settings per §5 (DND, Auto-Lock Never, brightness, Low Power off, portrait lock, volume).
- [ ] Mac: Focus on, apps quit, display sleep off, `caffeinate -d` running.
- [ ] Open https://rsm459-pc-optimum-fridge.vercel.app on the phone → **Checkout camera starts** (then back to Home). If unavailable: hotspot on → Mac joined → `cd app && npm run dev:phone` → open its `Network:` URL on the phone → accept the cert if asked.
- [ ] Plug the phone in → QuickTime → New Movie Recording → iPhone as camera → full screen. Confirm the mirror follows a tap.
- [ ] Open the backup video in a second QuickTime window, paused at 0:00, muted.
- [ ] Open the slides full-screen. Rehearse ⌘-Tab: slides → phone → video → slides.
- [ ] Triple-tap footer → **Reset demo** on the **Class demo** preset → dismiss any banner → leave on Home.
- [ ] Sticker board + spares at Vlad's seat; printed script at Forest's.

### T-10min — at the lectern, as the previous team wraps up

- [ ] HDMI in; projector shows the Mac (mirrored). Fix resolution if the picture is cropped.
- [ ] Phone still unlocked, on Home, mirror live in QuickTime (wake it if the preview went black: unlock the phone, re-pick the camera in the ▾ menu).
- [ ] Hosted app still open on the phone. If using the fallback: hotspot still joined; **re-check the IP** matches the phone URL (if it restarted, reopen the URL **before** Reset).
- [ ] **Reset demo** once more on the Class demo preset (clears anything from the T-1h check). Dismiss any banner.
- [ ] DND still on (phone and Mac). Volume up. Cable routed so nobody steps on it.
- [ ] Slides full-screen on slide 1; QuickTime (phone) and the backup video one ⌘-Tab away.
- [ ] Vlad has the board; Forest has the phone in hand before slide 7 ends.

---

## 7. Decision log / open items for Thursday

| Item | Default in this plan | Who decides |
|---|---|---|
| Primary mirror | Wired QuickTime | Forest |
| Backup | Pre-recorded video, Vlad narrates | Forest + Vlad |
| App connection | Public hosted URL over any internet connection; Personal Hotspot/dev server as fallback | Forest |
| Hosted build | **Live** at https://rsm459-pc-optimum-fridge.vercel.app; main pushes auto-redeploy | Confirmed |
| Laptop operator | Rex (TBC) | Team, Thursday |
| Mirrored displays vs presenter view | Mirrored | Forest / Rex |

---

## Sources (checked 2026-12-02)

- QuickTime Player: record/preview an iPhone over USB — Apple Support, "Record a movie in QuickTime Player": https://support.apple.com/guide/quicktime-player/qtp356b55534/mac
- AirPlay Receiver location and requirements (Wi-Fi + Bluetooth, same Apple ID or "Everyone") — Apple Support, "Change AirDrop & Continuity settings on Mac": https://support.apple.com/guide/mac-help/mchl6a407f99/mac
- AirPlay to Mac failing when the Mac is on the iPhone's Personal Hotspot — Apple Developer Forums thread: https://developer.apple.com/forums/thread/845349
- AirPlay blocked by wireless client isolation on campus/enterprise networks — JAMF community discussion: https://community.jamf.com/general-discussions-2/large-campus-network-best-practices-for-airplay-issues-with-lots-of-apple-tv-s-48576 and an Apple Communities thread on college Wi-Fi: https://discussions.apple.com/thread/253595136
- HTTPS requirement for the camera on a phone, and the self-signed-certificate step — this repo, `app/README.md` ("On a phone, same Wi-Fi") and `app/ASSUMPTIONS.md`.
