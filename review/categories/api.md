# API integration · `API`

## Applies when

- The change calls `fetch` or a function exported from `src/api/*`.
- The change adds or edits a function or type in `src/api/*`.
- The change adds an optimistic UI update around an API call.

## Rules

### API-1 · High · No stale responses
**Check:** When the input changes (search text, id prop) or the component unmounts
before the response arrives, the old response is ignored or the request is aborted
(an `active`/`ignore` flag in the effect cleanup, or `AbortController`).
**User impact:** Wrong or stale data. Fast typing shows results for an older query.
**Fail example:** `useEffect(() => { search(q).then(setResults) }, [q])` with no cleanup.
**Fix pattern:**
```ts
useEffect(() => {
  let active = true;
  search(q).then((r) => { if (active) setResults(r); });
  return () => { active = false; };
}, [q]);
```

### API-2 · Medium · Go through the shared client
**Check:** Components call functions in `src/api/*` (which use `request()` from
`src/api/client.ts`), not raw `fetch`. Raw `fetch` must check `res.ok`.
**User impact:** Silent failure. A 500 from raw `fetch` resolves normally and the UI shows nothing.
**Fail example:** `const data = await (await fetch('/api/users')).json()`
**Fix pattern:** Add a function to `src/api/*` that uses `request<T>()`, and call it.

### API-3 · Medium · Response data is typed safely
**Check:** No `any`, and no unchecked `as` casts on data that came from the network.
A cast is fine when the value is provably constrained (e.g. comes from a constant list).
**User impact:** Wrong data. A shape change in the API crashes the screen at runtime instead of failing typecheck.
**Fail example:** `const user = (await res.json()) as any`
**Fix pattern:** Type the call: `request<User>(...)`, and declare the type in `src/api/*`.

### API-4 · High · Optimistic updates roll back
**Check:** If the UI changes before the server confirms (remove, add, toggle,
archive), the change is undone when the request fails, and the user is told.
**User impact:** Wrong data. The item disappears, the request fails, and the user believes it worked.
**Fail example:**
```ts
onRemove(id);
deleteUser(id).catch(console.error);
```
**Fix pattern:**
```ts
onRemove(id);
try { await deleteUser(id); }
catch (err) { onRestore(id); onError(messageFrom(err)); }
```

### API-5 · Low · Request input is encoded
**Check:** Values put into URLs use `encodeURIComponent` or `URLSearchParams`.
**User impact:** Wrong data. Searching `a&b` or `#1` sends a broken query.
**Fail example:** `` request(`/api/users?q=${q}`) ``
**Fix pattern:** `` request(`/api/users?${new URLSearchParams({ q })}`) ``
