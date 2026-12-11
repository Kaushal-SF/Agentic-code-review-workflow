import { useState, type FormEvent } from 'react';
import { ApiError } from '../api/client';
import { createUser, ROLES, type Role, type User } from '../api/users';

export function AddUserForm({ onCreated }: { onCreated: (user: User) => void }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>('engineer');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isSubmitting) return;
    if (!name.trim() || !email.includes('@')) {
      setError('Please enter a name and a valid email.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createUser({ name: name.trim(), email: email.trim(), role });
      onCreated(created);
      setName('');
      setEmail('');
    } catch (err) {
      if (err instanceof ApiError && err.status >= 400 && err.status < 500 && err.body?.error) {
        // Validation error from the server, e.g. "Email is already taken".
        setError(err.body.error);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="card full">
      <h2>Add a person</h2>
      <form onSubmit={handleSubmit}>
        <input aria-label="Name" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <input aria-label="Email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value as Role)}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Adding…' : 'Add person'}</button>
      </form>
      {error && <p className="error">{error}</p>}
    </section>
  );
}
