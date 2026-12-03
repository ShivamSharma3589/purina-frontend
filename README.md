# CIM Frontend

The frontend web application for **Consumer Intent Modelling (CIM)** — an AI-powered predictive analytics platform built for modern marketing teams, brand strategists, and media planners. CIM moves beyond retrospective analytics by decoding, modelling, and predicting **active consumer intent** from multi-channel behavioural signals.

This package (`cim-frontend`) is an application that renders the CIM dashboards, visualisations, and conversational interface on top of the CIM backend APIs.

---

## About the CIM Application

CIM helps users understand *what consumers are about to do next* by combining search, social, and category signals into a unified intent view. The frontend exposes this through a set of interactive views:

- **Overview** — High-level intent KPIs, trend lines, and headline metrics.
- **Intent Overview** — Deep-dive into modelled consumer intent across segments and time.
- **Categories** — Category-level intent breakdown with drill-down.
- **Keywords** — Keyword-level performance, share of intent, and emerging terms.
- **Global View** — Geo/map-based visualisation of intent signals across markets.
- **Compare** — Side-by-side comparison of brands, categories, or time periods.
- **Architecture** — Visual view of the CIM data and modelling pipeline.
- **Chat** — Conversational, LLM-assisted analysis over CIM data.
- **Admin** — User, role, and configuration management.

### Tech stack

- **React 19** + **TypeScript** with **Vite** for dev/build.
- **React Router** for view navigation.
- **TanStack Query** for server state and caching.
- **Axios** for API calls to the CIM backend (`MDSWW-DTA-MEDIA-CIM-backend`).
- **Chart.js** / **react-chartjs-2** and **D3** (with **topojson-client**) for charts and maps.

## Prerequisites

- **Node.js 20.x** (matches the Docker build image) and **npm 10+**
- Access to a running instance of the **CIM backend** (`MDSWW-DTA-MEDIA-CIM-backend`) for live data


---

## Getting Started (Local Development)

1. **Install dependencies**

   ```bash
   npm i
   ```

   Use `npm install` if you are adding or updating packages.

2. **Configure environment**

   Create a `.env` by copying `.env.local` file in `cim-frontend/` and set the variables required by your environment:

3. **Start the dev server**

   ```bash
   npm run dev
   ```

   Vite will print the local URL (typically http://localhost:5173) with hot-module reloading enabled.

---

## Available Scripts

| Script            | Description                                                         |
| ----------------- | ------------------------------------------------------------------- |
| `npm run dev`     | Start the Vite dev server with HMR.                                 |
| `npm run build`   | Type-check with `tsc -b` and produce a production build in `dist/`. |
| `npm run preview` | Serve the production build locally for smoke-testing.               |
| `npm run lint`    | Run ESLint across the project.                                      |

---

## Production Build

Generate an optimised static bundle:

```bash
npm run build
```

The output is written to `dist/`. Preview it locally with:

```bash
npm run preview
```
---

## Related Repositories

- **`MDSWW-DTA-MEDIA-CIM-backend`** — Django-based backend and APIs consumed by this frontend.

---

## Credits

This application was developed with the assistance of **GitHub Copilot**, using **GitHub Copilot Business** licenses provided through the **WPP GitHub** organisation. Copilot was used across the team for code generation, refactoring, test scaffolding, and documentation support throughout the build of the CIM POC.

Thanks to WPP and the GroupM MDSWW DTA Media team for enabling Copilot Business access and supporting the development of this project.