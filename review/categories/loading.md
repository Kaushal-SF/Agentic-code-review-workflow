# Loading behaviour · `LOAD`

## Applies when

- The change adds or edits a loading flag (`isLoading`, `isSubmitting`, `status`), a spinner or a "Loading…" text.
- The change adds an async call whose result is shown in the UI.

## Rules

### LOAD-1 · High · Loading ends on every path
**Check:** The loading flag is reset on success **and** on failure (use `finally`,
or set it in both branches). Also when a stale request is ignored.
**User impact:** Stuck UI. When the request fails, the spinner never stops.
**Fail example:**
```ts
setIsLoading(true);
search(q).then((r) => { setResults(r); setIsLoading(false); }).catch(setError);
```
**Fix pattern:**
```ts
setIsLoading(true);
search(q).then(setResults).catch(setError).finally(() => setIsLoading(false));
```

### LOAD-2 · Medium · Loading, error, empty and data are distinct
**Check:** The UI can tell apart: still loading, failed, loaded but empty, and loaded with
data. "No results" must not show while loading or after a failure.
**User impact:** Confusing message. "No users found" flashes before results, or shows after an error.
**Fail example:** `{results.length === 0 && <p>No users found</p>}` with no loading/error check.
**Fix pattern:** Render in order: `isLoading` → `error` → empty → list.

### LOAD-3 · Medium · Progress is visible during actions
**Check:** A user-triggered action that takes time (save, delete, archive) shows that it
is in progress (button text, disabled state, spinner).
**User impact:** Stuck UI. Nothing happens on click, so the user clicks again or leaves.
**Fail example:** Delete button looks the same until the request finishes.
**Fix pattern:** `<button disabled={isDeleting}>{isDeleting ? 'Deleting…' : 'Delete'}</button>`
(Double submit of a form belongs to FORM-1.)

### LOAD-4 · Low · Initial state matches the first render
**Check:** If data loads on mount, the initial loading state is `true` (or the empty state
is hidden until the first response), so there is no flash of "empty".
**User impact:** Confusing message. A brief "No data" before the real data appears.
**Fail example:** `useState(false)` for `isLoading` while the fetch starts in `useEffect`.
**Fix pattern:** `useState(true)`, or a `status: 'idle' | 'loading' | ...` union.
