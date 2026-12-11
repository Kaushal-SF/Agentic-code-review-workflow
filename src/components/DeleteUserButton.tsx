import { ApiError } from '../api/client';
import { deleteUser, type User } from '../api/users';

interface Props {
  user: User;
  onRemove: (id: string) => void;
  onRestore: () => void;
  onError: (message: string) => void;
}

export function DeleteUserButton({ user, onRemove, onRestore, onError }: Props) {
  const handleDelete = async () => {
    onRemove(user.id);
    try {
      await deleteUser(user.id);
    } catch (err) {
      // Roll back the optimistic removal and tell the user why, if the server said.
      onRestore();
      const reason = err instanceof ApiError && err.body?.error ? err.body.error : 'Please try again.';
      onError(`Couldn't delete ${user.name}. ${reason}`);
    }
  };

  return (
    <button aria-label={`Delete ${user.name}`} onClick={handleDelete}>
      Delete
    </button>
  );
}
