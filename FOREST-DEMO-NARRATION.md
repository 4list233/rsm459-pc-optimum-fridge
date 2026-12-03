# Forest — solo video demo narration
Updated Dec 3, 2026. For Fri Dec 4, 10:10 AM, RSM459.

Play **demo-16x9.mp4**, then read only the last column. One presenter; no phone mirroring or co-presenter. Times are video time, rounded to the nearest second. Aim for a warm ~130 words/minute; pause rather than fill a hold. Runtime **3:15.63**, silent. This replaces the older live skit.

## Read-aloud script

| Video timestamp | What's on screen | What Forest says — word for word |
|---|---|---|
| 0:00–0:05 | My Fridge | This is Jonathan's Friday. I'll walk you through our PC Optimum Fridge concept. |
| 0:05–0:16 | Add groceries → Checkout at Loblaws | I tap Add groceries, then Checkout at Loblaws. This is a simulated till, not a real purchase. |
| 0:16–0:29 | Tap Spinach, Eggs, Paper towels | I add spinach, eggs, and paper towels. The basket grows with each tap. I'm using the tap-to-add checkout, so there's no camera to manage. |
| 0:29–0:38 | Basket total → Finish & pay → card | I finish and pay, then tap my PC Optimum card to collect points. |
| 0:38–0:40 | Points earned | These points are illustrative. |
| 0:40–0:51 | Update My Fridge consent sheet | Now it asks whether to update My Fridge. Two food items go in; paper towels stay out. I say yes. No grocery list to type. |
| 0:51–0:56 | Receipt → Go to Fridge | Two items added. I tap Go to Fridge. |
| 0:56–1:06 | Use soon group on top | The use-soon group comes first. These spoilage estimates are a planning guide, not exact dates. I can correct them if needed. |
| 1:06–1:15 | 7 PM → Home | Now it's seven. I'm tired, and takeout feels easier. Instead, I open PC Optimum. |
| 1:15–1:24 | AI tab → fridge prompt | I tap AI, then Use up my fridge tonight. The difference is fridge memory. |
| 1:24–1:35 | Thinking → Beef taco bowl answer | It checks what I already have and suggests a beef taco bowl, using ingredients that need using soon. |
| 1:35–1:44 | View in Tonight | I tap View in Tonight. Fifteen minutes, three steps, with fresh food and No Name pantry staples. |
| 1:44–1:54 | Recipe detail → Cooked it | I open the recipe. Brown the beef, warm tortillas, add tomatoes. Dinner feels manageable. Then I tap Cooked it. |
| 1:54–2:07 | Celebration → Nice! → cooked | Five hundred illustrative points, and a streak. I tap Nice. The cooked ingredients leave my fridge, so tomorrow's suggestion reflects what remains. |
| 2:07–2:18 | Next day, 2 PM banner | Next day, two o'clock. A dinner suggestion arrives before I'm exhausted. I tap the banner. |
| 2:18–2:34 | Stir-fry suggestion → Lock it in | Spinach and egg stir-fry. I tap Lock it in. Tonight's decision is made while I still have energy, not when I'm already hungry. |
| 2:34–2:49 | Savings hero | I open Savings. You saved by cooking what you bought, and versus takeout. Prices and comparisons are illustrative. The message celebrates progress, without guilt. |
| 2:49–2:59 | Shop list; spinach flag | I open Shop list. The spinach flag helps me buy a smaller amount next time. |
| 2:59–3:16 | Try it URL + QR | This is what it would look like — if you want to follow along, the app is live at this link, or scan the QR. It's our concept prototype. |

**Pacing check:** 335 spoken words in the full table; about 2:35 of speech at 130 words/minute, leaving about 41 seconds for breathing and screen holds across the 3:15.63 video. Rehearse to the row cues rather than speaking continuously.

## 20-second cut-down
“I'm showing a concept that remembers my groceries, helps me choose a quick dinner, and rewards me for cooking it. You saved is the message. The estimates and points are illustrative. Try the live prototype at this link, or scan the QR.”

## If the video won't play
Say: “I'll show the same prototype live instead.”
Open https://rsm459-pc-optimum-fridge.vercel.app on the laptop. Triple-tap the footer, select **Class demo**, **Reset demo**; triple-tap again → **7 PM** → close controls. **Home → AI → Use up my fridge tonight → View in Tonight → recipe → Cooked it → Nice! → Savings**. Use the cut-down narration if time is short. If the network also fails, show the locally saved end-card PNG and explain the same journey; do not debug on stage.

## Embed in Google Slides
1. Upload **demo-16x9.mp4** from the local demo-video folder to Google Drive; wait for processing.
2. In Slides: **Insert → Video → Google Drive**, choose the video.
3. Format options → Video playback: **Play (on click)**; start **0:00**, end **3:15.63** (or leave the full clip end unchanged). Enable **Mute audio**, though the file has no audio track.
4. Make the video fill the slide. Test in Present mode from the presenting laptop and account; verify Drive access for anyone who must present.
5. Keep both MP4s and the end-card still downloaded locally. Drive upload and Slides embedding are presenter steps, not performed by this task.

## Recording notes / reproduction
Based on final UI `f192387`; no app code changes. Production preview at port 4173.
`node app/scripts/record-demo-video.mjs` after `npm --prefix app ci`, `npm --prefix app run build`, and `npm --prefix app run preview -- --port 4173`.
Set `FFMPEG` to a local encoder executable if it is not on PATH; `VIDEO_OUT` optionally changes the destination.

The export uses high-resolution Chromium screenshot frames with deliberate holds and visible tap circles, rather than continuous motion: transitions, the banner and confetti are shown as captured states, not smooth animations. Demo-control jumps are excluded entirely. This prioritizes readable text and exact live narration timing. Full frame timing is in local `chapters.json`; human-readable chapters are in `CHAPTERS.md`. Videos and stills are intentionally not in git.
