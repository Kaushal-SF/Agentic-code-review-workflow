# Error handling · `ERR`

## Applies when

- The change adds or edits `try/catch`, `.catch(...)`, or an error state.
- The change adds an async call (API, promise) whose failure the UI must handle.

## Rules

### ERR-1 · High · Errors reach the user
**Check:** When the call fails, the user sees a message in the UI. Logging
(`console.error`) alone, an empty `catch`, or a blank area does not count.
**User impact:** Silent failure. The card or list is blank and the user does not know why.
**Fail example:** `getUser(id).then(setUser).catch((e) => console.error(e))`
**Fix pattern:**
```ts
const [error, setError] = useState<string | null>(null);
getUser(id).then(setUser).catch(() => setError('Could not load this user.'));
// render: {error && <p role="alert">{error}</p>}
```

### ERR-2 · Medium · The message is useful
**Check:** When the server gives a reason (`ApiError.body.error`), show it; otherwise
show a clear, human message. No raw `[object Object]`, stack traces or status codes alone.
**User impact:** Confusing message. "Something went wrong" when the server said why.
**Fail example:** `setError(String(err))`
**Fix pattern:**
```ts
const message = err instanceof ApiError && err.body?.error ? err.body.error : 'Could not save. Try again.';
```

### ERR-3 · Medium · Error state resets
**Check:** The previous error is cleared when the user retries or a new request starts,
and it is not left showing next to fresh data.
**User impact:** Confusing message. An old error stays on screen after a successful retry.
**Fail example:** `setError(msg)` on failure but never `setError(null)` before the next request.
**Fix pattern:** `setError(null)` at the start of each request.

### ERR-4 · Medium · The user can recover
**Check:** After an error the user can still act: retry, edit, or keep using the rest
of the screen. An error in one action must not wipe unrelated UI (e.g. a failed delete
replacing the whole list).
**User impact:** Stuck UI. One failed action hides everything else.
**Fail example:** a delete failure sets the list's `error`, so the list renders only the error.
**Fix pattern:** Keep a separate error state per action (`deleteError`), shown next to the action.

### ERR-5 · Low · Don't swallow unexpected errors
**Check:** A `catch` that only handles one kind of error (e.g. `status >= 500`, or
`ApiError`) does something sensible with everything else, not nothing.
**User impact:** Silent failure. A case nobody thought of fails without a trace.
**Fail example:** `catch (err) { if (err.status >= 500) setError(...) }` (a 4xx does nothing).
**Fix pattern:** End the branch with a general fallback message.
