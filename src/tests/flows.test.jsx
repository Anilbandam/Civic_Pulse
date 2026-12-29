import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from '../App';
import { makeStore } from '../store';

const student = { id: '1', name: 'Student', email: 'student@example.com', password: 'password123', role: 'citizen' };

const mockApi = () => vi.stubGlobal('fetch', vi.fn(async (url) => ({
  ok: true,
  status: 200,
  json: async () => (String(url).includes('/users?email') ? [student] : []),
})));

const start = (path) => render(
  <Provider store={makeStore()}><MemoryRouter initialEntries={[path]}><App /></MemoryRouter></Provider>,
);

afterEach(() => vi.unstubAllGlobals());

describe('user flows', () => {
  it('redirects a guest to login and shows validation', async () => {
    mockApi();
    start('/citizen');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(screen.getByText('Enter a valid email')).toBeInTheDocument();
  });

  it('logs a citizen in and opens the dashboard', async () => {
    mockApi();
    start('/login');
    await userEvent.type(screen.getByLabelText('Email'), student.email);
    await userEvent.type(screen.getByLabelText('Password'), student.password);
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('heading', { name: /, Student/ }, { timeout: 5000 })).toBeInTheDocument();
  });

  it('shows 404 for unknown pages', () => {
    start('/nowhere');
    expect(screen.getByText('404')).toBeInTheDocument();
  });
});
