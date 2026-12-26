import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import VerificationResult from '../components/VerificationResult';
import LoginPage from '../pages/LoginPage';
import VerifyPage from '../pages/VerifyPage';
import { authService, verifyService } from '../services/api';

vi.mock('../services/api', () => ({
  authService: {
    login: vi.fn(),
    isAuthenticated: vi.fn(() => false),
    getCurrentUser: vi.fn(() => null),
  },
  verifyService: {
    verifyById: vi.fn(),
    verifyFile: vi.fn(),
    testTamper: vi.fn(),
  },
}));

describe('StatusBadge', () => {
  it('renders Valid, Revoked, Tampered, Not Found, and Unavailable states', () => {
    const { rerender } = render(<StatusBadge status="VALID" />);
    expect(screen.getByText('Valid')).toBeInTheDocument();

    rerender(<StatusBadge status="REVOKED" />);
    expect(screen.getByText('Revoked')).toBeInTheDocument();

    rerender(<StatusBadge status="INVALID" />);
    expect(screen.getByText('Tampered')).toBeInTheDocument();

    rerender(<StatusBadge status="NOT_FOUND" />);
    expect(screen.getByText('Not Found')).toBeInTheDocument();

    rerender(<StatusBadge status="BLOCKCHAIN_UNAVAILABLE" />);
    expect(screen.getByText('Unavailable')).toBeInTheDocument();
  });
});

describe('VerificationResult', () => {
  it('displays VERIFIED status and expandable verification details', () => {
    render(
      <VerificationResult
        result={{
          status: 'VALID',
          is_authentic: true,
          certificate_id: 'CERT-2026-0001',
          hash_matches: true,
          is_revoked: false,
          issuer_authorized: true,
          blockchain_available: true,
          student_name: 'Ada Lovelace',
          institution_name: 'Metropolitan State University',
          degree: 'B.S. Computer Science',
          graduation_year: 2026,
          onchain_hash: '0x' + 'a'.repeat(64),
          tx_hash: '0x' + 'b'.repeat(64),
          block_number: 12,
          verified_at: '2026-05-15T10:00:00Z',
          message: 'Authenticity verified.',
        }}
      />
    );
    expect(screen.getByText('CERTIFICATE VERIFIED')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
    expect(screen.queryByText('Document Integrity')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /view verification details/i }));
    expect(screen.getByText('Document Integrity')).toBeInTheDocument();
    expect(screen.getByText('Authorized')).toBeInTheDocument();
  });

  it('displays VERIFICATION UNAVAILABLE without claiming verified', () => {
    render(
      <VerificationResult
        result={{
          status: 'BLOCKCHAIN_UNAVAILABLE',
          is_authentic: false,
          certificate_id: 'CERT-2026-0001',
          hash_matches: false,
          is_revoked: false,
          blockchain_available: false,
          message: 'Node unreachable',
        }}
      />
    );
    expect(screen.getByRole('heading', { name: 'VERIFICATION UNAVAILABLE' })).toBeInTheDocument();
    expect(screen.queryByText('CERTIFICATE VERIFIED')).not.toBeInTheDocument();
  });
});

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('submits credentials and shows error on failure', async () => {
    authService.login.mockRejectedValueOnce({
      response: { data: { detail: 'Incorrect email or password' } },
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('admin@university.edu'), {
      target: { value: 'admin@university.edu' },
    });
    fireEvent.change(screen.getByPlaceholderText('••••••••••••'), {
      target: { value: 'wrongpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in to dashboard/i }));

    await waitFor(() => {
      expect(screen.getByText('Incorrect email or password')).toBeInTheDocument();
    });
  });
});

describe('VerifyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('verifies a certificate by ID', async () => {
    verifyService.verifyById.mockResolvedValueOnce({
      status: 'NOT_FOUND',
      is_authentic: false,
      certificate_id: 'CERT-9999-0001',
      hash_matches: false,
      is_revoked: false,
      blockchain_available: true,
      message: 'No blockchain record exists for this certificate ID.',
    });

    render(
      <MemoryRouter>
        <VerifyPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText(/e\.g\. cert-2026-0001/i), {
      target: { value: 'CERT-9999-0001' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^verify$/i }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'CERTIFICATE NOT FOUND' })).toBeInTheDocument();
    });
  });
});
