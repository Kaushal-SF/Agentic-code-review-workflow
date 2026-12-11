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
    } catch {
      // Roll back the optimistic removal and tell the user.
      onRestore();
      onError(`Couldn't delete ${user.name}. Please try again.`);
    }
  };

  return (
    <button aria-label={`Delete ${user.name}`} onClick={handleDelete}>
      Delete
    </button>
  );
}
