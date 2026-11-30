# AshaVaani · A voice that cares

**Live:** https://ashavaani-nine.vercel.app · **ANM dashboard:** https://ashavaani-nine.vercel.app/dashboard/

Voice-first visit records for India's ASHA health workers. After a home visit she taps one button and speaks the way she'd report to her supervisor, in her own language, mixing in English words:

> "Sunita Devi, ward 4, saat mahine pregnant, BP 150 by 95, sar dard hai, Monday ko PHC jaane bola."

AshaVaani then:

1. **Structures it:** patient, ward, category, months of pregnancy or age, BP, weight, temperature, symptoms, action, follow-up date and place, each with a confidence score.
2. **Reads it back aloud** (numbers digit by digit) and asks *"Sahi hai?"*
3. **Confirm or correct by voice:** "Haan" saves it. "BP 140 by 95 hai" changes only that field and reads back just that field.
4. **Flags high-risk cases:** BP ≥140/90 in pregnancy, fever >102°F, newborn <2 kg, bleeding in pregnancy, pre-eclampsia signs. It shows a red alert and says *"Aaj hi ANM ya PHC ko batayein."*
5. **Morning briefing:** *"Aaj 3 follow-up hain. Pehla: Sunita Devi, PHC."*
6. **ANM dashboard** (`/dashboard`): high-risk cases at the top, overdue follow-ups, village-wise ASHA activity and recent records.

## Built for the field

- **Offline-first PWA:** installs from a link with no Play Store needed. Records live in IndexedDB on the phone, and a service worker caches the app. Unsynced visits show "sync baaki" and sync when the network returns.
- **Indian languages:** Hindi, Marathi, Bengali and Tamil for speech recognition and spoken prompts. The parser understands Hindi-English code-mixing in both Roman and Devanagari script (`BP 150 by 95`, `बीपी 150 बाय 95`, `saat mahine`, `सोमवार`, `kal`/`parso`, `7 din baad`).
- **Never guesses silently:** any field below 70% confidence is marked amber ("Jaanchein"). Missing required fields are asked for one at a time, and for an unclear name it offers two big buttons. Values are range-checked in code, so an impossible BP or weight is never accepted as "sure".
- **Accessible:** large type, high contrast, touch targets of 48px and up, and one primary action per screen. Typing is optional and only a fallback.
- **Privacy:** no audio is stored, only the structured record.

## Run

**One command (Docker):**

```bash
docker compose up --build
```

Then open http://localhost:3000 (ANM dashboard: http://localhost:3000/dashboard/). No secret keys or environment variables are needed.

**Without Docker:**

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export in ./out
```

Use **Chrome** (desktop or Android) for voice. Other browsers, or a denied mic, fall back to typing with one-tap demo sentences. **Reset demo** (footer) restores the sample patients.

## Stack

Next.js 15 (static export) · TypeScript · Tailwind CSS · GSAP · Lucide · IndexedDB · Web Speech API (recognition + synthesis) · PWA manifest + service worker.

### Production path
Swap in Bhashini or Sarvam AI for Indic speech-to-text and text-to-speech, and an LLM with a strict JSON schema for extraction. The interface is already there: `parseVisit()` returns the same fields with per-field confidence, and `assessRisk()` re-checks the values in code.

## Submission assets

- `media/AshaVaani-demo.mp4`: demo video (1:47). Regenerate with `node scripts/demo/record.js` while `npx serve out -l 4173` serves the build (copy `scripts/demo/stage.html` and `public/icon.svg` into `out/` first). The demo video uses a scripted stand-in for the mic and speaker and shows both sides as speech bubbles.
- `media/AshaVaani-pitch-deck.pdf`: pitch deck (source: `scripts/deck/deck.html`).
- `media/screens/`: UI screenshots.
