# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Start Vite dev server
- `npm run build` — TypeScript check + Vite production build
- `npm run lint` — ESLint
- `npx vitest run` — Run all tests once
- `npx vitest run src/__tests__/validation.test.ts` — Run a single test file
- `npx tsc --noEmit` — Type-check without building

## Architecture

### App-level state (App.tsx)

Four independent state variables:
- `activeSection: 'home' | 'parcel-split'` — which sidebar section is shown
- `commercialEntity: string` + `societyCode: string` — global context selected in the sidebar, passed as props to all features
- `isDarkMode: boolean` — persisted to `localStorage` under key `'theme'`; sets `data-theme="dark"` on `<html>`

Navigation to the parcel-split section renders `ParcelSplitScreen`, which internally manages its own `loadedData` state to switch between the loader form and `ParcelViewer`. A `beforeunload` warning fires whenever `loadedData !== null`.

### Two-layer type system (src/utils/types.ts)

- **Raw input types** (`RawInputJson`, `RawOrder`, `RawParcel`, `RawPacket`, `RawArticle`): match the real nested JSON format — `orders[].parcels[].packets[].articles[]`
- **Simplified input type** (`SimplifiedParcelInput`): a flat `parcelLines[]` format used for simpler test/upload files
- **Internal types** (`OriginalLine`, `DestinationLine`, `DestinationParcel`): used by all UI and hook logic
- **Metadata type** (`ParcelMetadata`): carries parcel-level fields needed to build the output envelope
- `COMMERCIAL_ENTITIES` and `SOCIETY_CODES` are const arrays typed as `const` — extend them when adding new entities

### JSON pipeline

**Loading** (`src/utils/jsonLoader.ts`):
- `loadParcel()` — POSTs to the REST API (`/api/parcel/untreatedparcels`) with `warehouseCode`, `parcelStatus`, `parcelYear`, `parcels[]`. Only the nested format is expected from the API.
- `loadParcelFromFile()` — parses a user-uploaded `File` object; auto-detects `isNestedFormat` (has `orders[]`) vs `isSimplifiedFormat` (has `parcelLines[]`)
- Nested format: finds the matching order by `societyCode` then parcel by `parcelYear`+`parcelNumber`; builds `ParcelMetadata` from the order/parcel fields
- Simplified format: metadata fields (carrier, clientNumber, etc.) are blank

**Saving** (`src/utils/jsonSaver.ts`):
- `buildOutputJson()` — wraps destination parcels in a `splitParcelRequest` envelope
  - `sequenceNumber` increments per destination parcel: `metadata.sequenceNumber + index`
  - `sender`, `environment`, `tokenSession` come from `src/config/api.yaml`
  - `languageCode` is `' '` (single space)
  - `step.eventType` is `'DECLACOL'`
- `saveResultJson()` — uses File System Access API (`showSaveFilePicker`) with `<a download>` fallback

### API configuration (src/config/api.yaml)

Single source of truth for all runtime API and output envelope parameters: `apiUrl`, `warehouseCode`, `parcelStatus`, `environment`, `tokenSession`, `senderCode`. Loaded at build time via `@modyfi/vite-plugin-yaml`. TypeScript declaration is in `src/config/yaml.d.ts`.

The Vite dev server proxies `/api/*` → `https://vol-service-orderapi.uat.laredoute.internal` (`vite.config.ts`) to bypass CORS in development.

### State hooks (no Redux/Zustand)

- **`useParcelSplit`** — owns `originalLines`, `destParcels`, `nextParcelId`. Key behaviours:
  - `qtyRemaining` on `OriginalLine` decrements as quantities are moved to destination parcels
  - Empty destination parcels are auto-destroyed after any removal or move operation
  - `getSnapshot()` / `restoreSnapshot()` power undo/redo
  - `canConclude` is `true` only when `validateSplit()` returns no errors
- **`useUndoRedo<T>`** — generic snapshot stack (`past[]` / `future[]`, max 50). Callers push a snapshot *before* mutating state via `saveSnapshotAndExecute()` in ParcelViewer
- **`useAutoSave`** — debounced 1 s write to `localStorage` under key `parcel-splitting-tool-{fullParcelId}`. Call `getSavedState(fullParcelId)` to read back
- **`useMultiSelect`** — Ctrl/Cmd+click to toggle, Shift+click for range, `selectMode` for mobile-style toggle

### DnD (ParcelViewer.tsx)

`@dnd-kit` with `PointerSensor` (8 px distance) + `TouchSensor` (200 ms delay, 5 px tolerance).

Drag IDs:
- Original table rows: `original-{lineId}`
- Destination card rows: `dest-{parcelId}-{lineId}`
- New-parcel drop zone: `type: 'new-parcel'` in droppable data

When dragging a single original line with `qtyRemaining > 1`, a `SplitModal` opens to ask how many units to move. Multi-select drags always move full remaining quantities.

### Keyboard shortcuts (active in viewer, blocked by modals)

- `Ctrl/Cmd+Z` — undo
- `Ctrl/Cmd+Y` or `Ctrl/Cmd+Shift+Z` — redo
- `Ctrl/Cmd+A` — select all undistributed lines
- `Escape` — clear selection

### Styling

CSS Modules per component + global CSS custom properties in `src/styles/global.css`. Font is Inter (loaded from Google Fonts in `index.html`).

Key design tokens: `--border-radius: 10px`, `--border-radius-sm: 6px`, `--shadow-sm/md/lg` (multi-layer), and semantic color variables (`--color-primary`, `--color-success`, etc.) with full dark-mode overrides under `[data-theme="dark"]`.

## Output

Files are saved as `{entity}_{societyCode}_{year}{parcelNumber}_splited.json` via File System Access API with download fallback.

## Language

All UI text (labels, buttons, errors, messages) must be in English.
