# Forms and user input · `FORM`

## Applies when

- The change adds or edits a `<form>`, inputs, a submit handler, or validation.
- The change adds a button that creates or changes data.

## Rules

### FORM-1 · High · No duplicate submits
**Check:** While a submit is in flight, a second click or Enter does nothing: the handler
returns early on `isSubmitting` **and** the button is `disabled`.
**User impact:** Duplicate action. A double-click creates two records.
**Fail example:** `<button type="submit">Save</button>` with no in-flight guard.
**Fix pattern:**
```ts
if (isSubmitting) return;
setIsSubmitting(true);
// ...
<button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Save'}</button>
```

### FORM-2 · High · Server validation errors are shown
**Check:** 4xx responses (e.g. 422 "Email already in use") are shown to the user, ideally
next to the field (`ApiError.body.field`). Not only 5xx.
**User impact:** Silent failure. The form does nothing and the user does not know the email is taken.
**Fail example:** `if (err instanceof ApiError && err.status >= 500) setError(...)`
**Fix pattern:**
```ts
if (err instanceof ApiError && err.status < 500) setError(err.body?.error ?? err.message);
else setError('Could not save. Try again.');
```

### FORM-3 · Medium · Input is kept on failure
**Check:** The form is reset only after success. On failure the user's input stays.
**User impact:** Lost input. The user retypes everything after one error.
**Fail example:** `reset()` before `await createUser(...)`, or in `finally`.
**Fix pattern:** Call `reset()` after the awaited call succeeds.

### FORM-4 · Medium · Cheap checks happen before submit
**Check:** Required fields and obvious formats are checked on the client
(`required`, `type="email"`, or a check in the handler) before calling the API.
**User impact:** Confusing message. An empty form makes a round trip and returns a vague error.
**Fail example:** Submit with an empty name posts `{ name: '' }`.
**Fix pattern:** `<input required ...>` or `if (!name.trim()) return setError('Name is required');`

### FORM-5 · Low · Input values are typed safely
**Check:** Casting an input value (`e.target.value as Role`) is fine **only** when the
options come from a constant list in code. A free-text value cast to a union is a finding.
**User impact:** Wrong data. Arbitrary text sent where the API expects one of a few values.
**Fail example:** `<input onChange={(e) => setRole(e.target.value as Role)} />`
**Fix pattern:** Use a `<select>` built from the constant list, or validate before casting.
