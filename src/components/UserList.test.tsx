import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserList } from './UserList';

test('shows people and filters by search', async () => {
  render(<UserList refreshKey={0} onSelect={() => {}} />);
  expect(await screen.findByText('Ana Lopez')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText('Search people'), 'chen');
  expect(await screen.findByText('Chen Wei')).toBeInTheDocument();
  expect(screen.queryByText('Ana Lopez')).not.toBeInTheDocument();
});
