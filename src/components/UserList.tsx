import { useEffect, useState } from 'react';
import { searchUsers, type User } from '../api/users';
import { DeleteUserButton } from './DeleteUserButton';

interface Props {
  refreshKey: number;
  onSelect: (id: string) => void;
}

export function UserList({ refreshKey, onSelect }: Props) {
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    // Ignore responses from outdated queries (and after unmount).
    let active = true;
    setIsLoading(true);
    setError(null);
    searchUsers(query)
      .then((data) => {
        if (active) setUsers(data);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, refreshKey]);

  const removeUser = (id: string) => setUsers((prev) => prev.filter((u) => u.id !== id));

  // Put a user back at its original position if a delete fails.
  const restoreUser = (user: User, index: number) =>
    setUsers((prev) => [...prev.slice(0, index), user, ...prev.slice(index)]);

  return (
    <section className="card">
      <h2>People</h2>
      <input
        aria-label="Search people"
        placeholder="Search by name…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {deleteError && <p className="error">{deleteError}</p>}
      {isLoading ? (
        <p className="muted">Loading…</p>
      ) : error ? (
        <p className="error">Couldn't load people: {error}</p>
      ) : users.length === 0 ? (
        <p className="muted">No people found.</p>
      ) : (
        <ul>
          {users.map((user, index) => (
            <li key={user.id}>
              <button className="link" onClick={() => onSelect(user.id)}>
                {user.name}
              </button>
              <DeleteUserButton
                user={user}
                onRemove={removeUser}
                onRestore={() => restoreUser(user, index)}
                onError={setDeleteError}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
