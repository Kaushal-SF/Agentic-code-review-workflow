import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectList } from './ProjectList';

test('lists projects and creates a new one', async () => {
  render(<ProjectList />);
  expect(await screen.findByText('Website redesign')).toBeInTheDocument();

  await userEvent.type(screen.getByLabelText('Project name'), 'Data platform');
  await userEvent.click(screen.getByRole('button', { name: 'New project' }));
  expect(await screen.findByText('Data platform')).toBeInTheDocument();
});
