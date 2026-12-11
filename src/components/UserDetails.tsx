import { useEffect, useState } from 'react';
import { getUser, type User } from '../api/users';

export function UserDetails({ userId }: { userId: string | null }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    setUser(null);
    setIsLoading(true);
    getUser(userId)
      .then((data) => {
        if (!cancelled) setUser(data);
      })
      .catch((err) => console.error('Failed to load user', err))
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [userId]);

  return (
    <section className="card">
      <h2>Details</h2>
      {!userId ? (
        <p className="muted">Select a person to see details.</p>
      ) : isLoading ? (
        <p className="muted">Loading details…</p>
      ) : (
        user && (
          <dl>
            <dt>Name</dt>
            <dd>{user.name}</dd>
            <dt>Email</dt>
            <dd>{user.email}</dd>
            <dt>Role</dt>
            <dd>{user.role}</dd>
          </dl>
        )
      )}
    </section>
  );
}
