# Phone 3D — Frontend

A one-page iPhone 18 Pro showcase with a 3D phone that moves as you scroll, built with React and three.js. The interface is in Thai.

**Live site: https://peerapatkunkid.github.io/phone-3d-fe/**

The API lives in [phone-3d-be](https://github.com/PeerapatKunkid/phone-3d-be) (Go and PostgreSQL).

> This is a personal learning project and is not affiliated with Apple. The 3D model, its internal parts and the color shades are approximations.

## Features

- **Scroll-driven animation:** the phone turns, zooms and moves between scenes as you scroll
- **Camera scene** with a variable aperture that opens and closes
- **Exploded view** that separates the screen, battery, logic board, chip and back panel
- **Color picker** that repaints the phone, the page background and the lock screen
- **Live lock screen** showing the current time and date
- **Drag to rotate** with a mouse or a finger
- **Responsive**, with support for the reduced motion setting

## Stack

| Part | Technology |
| --- | --- |
| UI | React 19, TypeScript 7 |
| Build | Vite 8 |
| 3D | three.js, React Three Fiber, drei |
| Styling | Plain CSS |
| Font | Anuphan (Fontsource) |
| Hosting | GitHub Actions, GitHub Pages |

## Getting started

You need Node.js 22.12 or later, with [phone-3d-be](https://github.com/PeerapatKunkid/phone-3d-be) already running at `http://localhost:8081`.

```bash
git clone https://github.com/PeerapatKunkid/phone-3d-fe.git
cd phone-3d-fe

npm ci
npm run dev
```

Open the URL shown in the terminal (usually `http://localhost:5173`).

The page asks the API for `IPHONE` by default. Add `?type=SAMSUNG` to the URL to see the error page.

In development, Vite proxies `/api` to the backend, so CORS is not an issue.

## Deployment

Every push to `main` builds the site and publishes it to GitHub Pages ([deploy.yml](.github/workflows/deploy.yml)).

GitHub Pages only hosts static files, so the live site does not call the API. It is built with `VITE_STATIC_DATA=true` and reads [iphone.json](public/mock/iphone.json), a saved copy of the API response. To update it, run the backend and save the response again:

```bash
curl "http://localhost:8081/api/phone?type=IPHONE" -o public/mock/iphone.json
```

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Preview the production build |

## Project structure

```
src/
├── App.tsx          page content, loading and error states
├── api.ts           API types and request
├── styles.css       layout and colors
└── three/
    ├── PhoneScene.tsx   canvas, lighting and movement
    ├── PhoneModel.tsx   the phone, built part by part
    ├── poses.ts         where the phone is in each scene
    ├── geometry.ts      rounded shapes and the aperture
    └── textures.ts      lock screen and chip label
```

## Code highlights

- **No 3D model or image files:** the phone is built from code using its real dimensions, and the lock screen is drawn on a canvas ([PhoneModel.tsx](src/three/PhoneModel.tsx), [textures.ts](src/three/textures.ts)).
- **Animation as data:** each scene is one set of numbers, and scrolling blends from one to the next ([poses.ts](src/three/poses.ts)).

## Not done yet

- Samsung page
- Automated tests
