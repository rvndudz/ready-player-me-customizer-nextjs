# Ready Player Me clipboard helper (Next.js)

Embed the Ready Player Me Avatar Creator, capture the exported RPM URL via the frame API, and copy it to your clipboard.

## Quick start
- Install dependencies: `npm install`
- Copy envs: `cp .env.example .env` (or set values manually)
- Run locally: `npm run dev` then open http://localhost:3000
- Export an avatar; the RPM link appears in the sidebar and can be copied with one click.

## Configuration
- `NEXT_PUBLIC_RPM_APP_ID` - preferred; the app ID from Ready Player Me Studio. Uses `https://create.readyplayer.me/avatar?appId=<id>&frameApi=1`.
- `NEXT_PUBLIC_RPM_SUBDOMAIN` - fallback if you still use the classic subdomain flow (defaults to `demo` -> `https://demo.readyplayer.me/avatar?frameApi=1`).

## How it works
- The home page embeds the hosted creator in an iframe and subscribes to `v1.avatar.exported` (and `v1.user.set`) via `postMessage`.
- On export, the RPM GLB/VRM URL is displayed and can be copied from the sidebar.
