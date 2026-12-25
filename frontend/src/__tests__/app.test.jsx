import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import StatusBadge from '../components/StatusBadge';
import VerificationResultCard from '../components/VerificationResultCard';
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
  blockchainService: {
    getTransaction: vi.fn(),
  },
}));

describe('StatusBadge', () => {
  it('renders VALID, REVOKED, INVALID, NOT_FOUND, and BLOCKCHAIN_UNAVAILABLE states', () => {
    const { rerender } = render(<StatusBadge status="VALID" />);
    expect(screen.getByText('VALID')).toBeInTheDocument();

    rerender(<StatusBadge status="REVOKED" />);
    expect(screen.getByText('REVOKED')).toBeInTheDocument();

    rerender(<StatusBadge status="INVALID" />);
    expect(screen.getByText('TAMPERED / INVALID')).toBeInTheDocument();

    rerender(<StatusBadge status="NOT_FOUND" />);
    expect(screen.getByText('NOT FOUND')).toBeInTheDocument();

    rerender(<StatusBadge status="BLOCKCHAIN_UNAVAILABLE" />);
    expect(screen.getByText('NODE UNAVAILABLE')).toBeInTheDocument();
  });
});

describe('VerificationResultCard', () => {
  it('displays 4-pillar trust breakdown for a VALID certificate', () => {
    render(
      <VerificationResultCard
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
          issue_date: '2026-05-15',
          onchain_hash: '0x' + 'a'.repeat(64),
          tx_hash: '0x' + 'b'.repeat(64),
          issuer_address: '0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
          block_number: 12,
          message: 'Authenticity verified.',
        }}
      />
    );
    expect(screen.getByText('VERIFIED AND VALID')).toBeInTheDocument();
    expect(screen.getByText('Hash Verified')).toBeInTheDocument();
    expect(screen.getByText('Authorized Issuer')).toBeInTheDocument();
    expect(screen.getByText('Not Revoked')).toBeInTheDocument();
    expect(screen.getByText('Ada Lovelace')).toBeInTheDocument();
  });

  it('displays BLOCKCHAIN UNAVAILABLE state without claiming verified', () => {
    render(
      <VerificationResultCard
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
    expect(screen.getByText('BLOCKCHAIN UNAVAILABLE')).toBeInTheDocument();
    expect(screen.queryByText('VERIFIED AND VALID')).not.toBeInTheDocument();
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

    fireEvent.click(screen.getByRole('button', { name: /verify by id/i }));
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. cert-2026-0001/i), {
      target: { value: 'CERT-9999-0001' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify certificate id/i }));

    await waitFor(() => {
      expect(screen.getByText('CERTIFICATE NOT FOUND')).toBeInTheDocument();
    });
  });
});
