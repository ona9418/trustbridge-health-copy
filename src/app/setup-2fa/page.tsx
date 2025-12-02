// src/app/setup-2fa/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { enrollTotp, verifyTotp } from '@/lib/api-client';

export default function Setup2FAPage() {
  const router = useRouter();
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [totpCode, setTotpCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'enroll' | 'verify'>('enroll');

  useEffect(() => {
    enrollTotp()
      .then((response) => {
        setQrCodeUrl(response.qrCodeUrl);
        setSecret(response.secret);
        setBackupCodes(response.backupCodes);
        setStep('verify');
      })
      .catch((err) => {
        setError(err.message || 'Failed to enroll in 2FA');
      });
  }, []);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await verifyTotp(totpCode);
      setSuccess('2FA enabled successfully!');
      setTimeout(() => {
        router.push('/patient');
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-center">
      <div className="card auth-card auth-card-lg">
        <h1 className="page-title">Setup Two-Factor Authentication</h1>

        {step === 'enroll' && (
          <div className="text-center">
            <div>Loading QR code...</div>
          </div>
        )}

        {step === 'verify' && (
          <>
            <div className="mb-6">
              <p className="mb-4 text-gray">
                1. Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
              </p>
              {qrCodeUrl && (
                <div className="text-center mb-4">
                  <img src={qrCodeUrl} alt="QR Code" className="qr-image" />
                </div>
              )}
              <p className="mb-4 text-gray">
                2. Or enter this secret manually: <code className="code-snippet">{secret}</code>
              </p>
              <p className="mb-4 text-gray">
                3. Enter the 6-digit code from your app to verify:
              </p>
            </div>

            <form onSubmit={handleVerify}>
              <div className="form-group">
                <label className="form-label" htmlFor="totpCode">2FA Code</label>
                <input
                  id="totpCode"
                  type="text"
                  className="form-input input-totp"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  maxLength={6}
                  required
                  disabled={loading}
                />
              </div>

              {error && <div className="error-message">{error}</div>}
              {success && <div className="success-message">{success}</div>}

              <button
                type="submit"
                className="btn btn-primary w-full mt-4"
                disabled={loading || totpCode.length !== 6}
              >
                {loading ? 'Verifying...' : 'Verify & Enable 2FA'}
              </button>
            </form>

            {backupCodes.length > 0 && (
              <div className="backup-codes-box">
                <p className="font-bold mb-2">⚠️ Save these backup codes:</p>
                <div className="backup-grid">
                  {backupCodes.map((code, i) => (
                    <div key={i} className="backup-item">{code}</div>
                  ))}
                </div>
                <p className="mt-2 text-sm" style={{ color: '#92400e' }}>
                  Store these in a safe place. You can use them to access your account if you lose your device.
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}