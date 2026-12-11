import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddUserForm } from './AddUserForm';

test('creates a user', async () => {
  const onCreated = vi.fn();
  render(<AddUserForm onCreated={onCreated} />);

  await userEvent.type(screen.getByLabelText('Name'), 'Eve Adams');
  await userEvent.type(screen.getByLabelText('Email'), 'eve@example.com');
  await userEvent.click(screen.getByRole('button', { name: 'Add person' }));

  expect(onCreated).toHaveBeenCalledWith(expect.objectContaining({ name: 'Eve Adams' }));
});

test('validates input before calling the API', async () => {
  render(<AddUserForm onCreated={() => {}} />);
  await userEvent.click(screen.getByRole('button', { name: 'Add person' }));
  expect(screen.getByText('Please enter a name and a valid email.')).toBeInTheDocument();
});
