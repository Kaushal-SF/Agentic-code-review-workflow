import { deleteUser, type User } from '../api/users';

interface Props {
  user: User;
  onRemove: (id: string) => void;
}

export function DeleteUserButton({ user, onRemove }: Props) {
  const handleDelete = async () => {
    onRemove(user.id);
    try {
      await deleteUser(user.id);
    } catch (err) {
      console.warn('Delete failed', err);
    }
  };

  return (
    <button aria-label={`Delete ${user.name}`} onClick={handleDelete}>
      Delete
    </button>
  );
}
