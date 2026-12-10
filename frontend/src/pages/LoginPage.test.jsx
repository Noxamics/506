// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../contexts/AuthContext.jsx';
import { ConfirmProvider } from '../contexts/ConfirmContext.jsx';
import { ToastProvider } from '../contexts/ToastContext.jsx';
import { login as loginRequest } from '../services/authService.js';
import { LoginPage } from './LoginPage.jsx';

vi.mock('../services/authService.js', () => ({
  getCurrentUser: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
}));

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <ToastProvider>
        <ConfirmProvider>
          <AuthProvider>
            <LoginPage />
          </AuthProvider>
        </ConfirmProvider>
      </ToastProvider>
    </MemoryRouter>,
  );
}

async function submitCredentials() {
  fireEvent.change(await screen.findByLabelText(/ALAMAT EMAIL/i), {
    target: { value: 'test@example.com' },
  });
  fireEvent.change(screen.getByLabelText(/KATA SANDI/i), {
    target: { value: 'secret123' },
  });
  fireEvent.click(screen.getByRole('button', { name: /masuk ke ruang kita/i }));
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('menampilkan judul halaman dan form login', async () => {
    const { getCurrentUser } = await import('../services/authService.js');
    getCurrentUser.mockRejectedValue(new Error('belum login'));

    renderLogin();

    expect(
      await screen.findByRole('heading', { name: /tempat untuk/i }),
    ).toBeTruthy();
    expect(screen.getByLabelText(/ALAMAT EMAIL/i)).toBeTruthy();
    expect(screen.getByLabelText(/KATA SANDI/i)).toBeTruthy();
  });

  it('mengirim kredensial dan remember ke service login', async () => {
    const { getCurrentUser } = await import('../services/authService.js');
    getCurrentUser.mockRejectedValue(new Error('belum login'));
    loginRequest.mockResolvedValue({ id: 1, email: 'test@example.com' });

    renderLogin();
    await submitCredentials();

    await waitFor(() => {
      expect(loginRequest).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'secret123',
        remember: false,
      });
    });
  });

  it('menampilkan pesan error saat login gagal', async () => {
    const { getCurrentUser } = await import('../services/authService.js');
    getCurrentUser.mockRejectedValue(new Error('belum login'));
    loginRequest.mockRejectedValue({
      response: { data: { message: 'Email atau kata sandi tidak sesuai.' } },
    });

    renderLogin();
    await submitCredentials();

    const error = await screen.findByText('Email atau kata sandi tidak sesuai.');
    expect(error.className).toContain('login-error');
  });
});
