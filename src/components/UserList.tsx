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

  useEffect(() => {
    setIsLoading(true);
    setError(null);
    searchUsers(query)
      .then((data) => {
        setUsers(data);
        setIsLoading(false);
      })
      .catch((err: Error) => {
        setError(err.message);
      });
  }, [query, refreshKey]);

  const removeUser = (id: string) => setUsers((prev) => prev.filter((u) => u.id !== id));

  return (
    <section className="card">
      <h2>People</h2>
      <input
        aria-label="Search people"
        placeholder="Search by name…"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      {isLoading ? (
        <p className="muted">Loading…</p>
      ) : error ? (
        <p className="error">Couldn't load people: {error}</p>
      ) : users.length === 0 ? (
        <p className="muted">No people found.</p>
      ) : (
        <ul>
          {users.map((user) => (
            <li key={user.id}>
              <button className="link" onClick={() => onSelect(user.id)}>
                {user.name}
              </button>
              <DeleteUserButton user={user} onRemove={removeUser} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
