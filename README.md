# CivicPulse

Smart city issue reporting and resolution platform (React capstone).

> The authentication and API are **simulated** for learning. This is not production-secure and not a live civic service.

## Run it

Needs Node.js 18 or newer.

```bash
npm install
npm run dev      # starts the mock API (3001) and the app (5173)
npm test
npm run build
npm run seed     # reset sample data
```

| Role | Email | Password |
|---|---|---|
| Citizen | student@example.com | password123 |
| Admin | admin@example.com | password123 |
| Field officer | officer@example.com | password123 |

## Features

Authentication with three roles, citizen dashboard, 4-step report form (drafts, undo/redo, image drop), explorer (debounced search, URL filters, pagination, bookmarks), map (OpenStreetMap, Nominatim, geolocation), details page (votes, nested comments, weather), admin Kanban (drag and drop, bulk updates, history), analytics with CSV export, polling notifications, dark mode, Ctrl+K palette.

## Architecture

```
src/
  components/  common (UI kit, modal, tabs, error boundary), layouts, forms, charts
  features/    complaints, notifications
  pages/       citizen, admin, officer, auth, shared pages
  hooks/       useFetch, useDebounce, useLocalStorage, usePagination, usePolling,
               useGeolocation, useOnlineStatus, useOutsideClick
  context/     auth (useAuth), theme (useTheme), toasts
  store/       Redux Toolkit complaints slice (normalized)
  services/    API client
  routes/      lazy and role-protected routes
```

Data flow: component → thunk → API → Redux store → selectors → UI.

## Where each React concept is (viva guide)

| Concept | File |
|---|---|
| useReducer, useRef | pages/citizen/ReportIssue.jsx |
| useMemo, useCallback, useTransition, useDeferredValue, useSearchParams | pages/Explorer.jsx |
| useLayoutEffect | context/ThemeContext.jsx |
| useImperativeHandle | components/common/CommandPalette.jsx |
| useId, portals, compound components, render props, error boundary | components/common/ui.jsx |
| Higher-order component | routes/ProtectedRoute.jsx |
| lazy and Suspense | routes/AppRoutes.jsx |
| React.memo | features/complaints/ComplaintCard.jsx |
| Recursive component | features/complaints/Comments.jsx |
| Optimistic updates | store/complaintsSlice.js, useBookmarks.js |
| Request cancellation | hooks/dataHooks.js (useFetch) |

**Why Redux and Context?** Complaints change from many screens and need optimistic updates, so they live in Redux. Auth and theme change rarely, so Context is enough.

**How are failures handled?** Loading, error and empty states; optimistic changes roll back; the draft stays saved if submit fails.

## Deploy

1. Push to GitHub.
2. API: create a Node web service (for example on Render). Build `npm install`, start `npm run start:api`.
3. App: deploy to Vercel or Netlify. Build `npm run build`, output `dist`, set `VITE_API_URL` to the API URL.

Free hosts may reset `db.json` on restart, and anyone with the API URL can read or change the data, so use sample data only.

## Demo script

1. Citizen submits a report. 2. Find it with search, view location, comment. 3. Admin assigns an officer and drags it across the board. 4. Citizen sees the status and notification; admin checks analytics. 5. Stop the API to show error handling, then run a test.

## Known limits

- Bonus items not built: virtualized lists, infinite scroll, offline-first sync.
- Role checks happen only in the browser.
- Filtering and pagination run on the client, which suits small mock data.

## Screenshots

Add your own screenshots here.
