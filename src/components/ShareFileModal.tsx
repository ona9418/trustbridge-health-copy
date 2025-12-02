// src/components/ShareFileModal.tsx
'use client';

import { useState, useEffect } from 'react';
import { shareFile, getAdminUsers } from '@/lib/api-client';

interface ShareFileModalProps {
  fileId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

interface Provider {
  id: string;
  email: string;
  name: string | null;
  role: string;
}

export default function ShareFileModal({ fileId, onClose, onSuccess }: ShareFileModalProps) {
  const [users, setUsers] = useState<Provider[]>([]);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [loading, setLoading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Try to get providers first
      try {
        const response = await fetch('/api/users/providers');
        if (response.ok) {
          const data = await response.json();
          setUsers(data.providers || []);
          setLoading(false);
          return;
        }
      } catch (err) {}

      // Fallback to admin users endpoint
      const response = await getAdminUsers({ pageSize: 100 });
      const providers = response.data.filter(u => u.role === 'PROVIDER');
      setUsers(providers.map(u => ({
        id: u.id,
        email: u.email,
        name: u.name,
        role: u.role,
      })));
    } catch (err: any) {
      setError(err.message || 'Failed to load providers');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async () => {
    if (!selectedUserId) {
      setError('Please select a provider');
      return;
    }
    try {
      setSharing(true);
      setError('');
      setSuccess('');
      await shareFile({ fileId, granteeId: selectedUserId, canDownload: true });
      setSuccess('File shared successfully!');
      setTimeout(() => {
        onClose();
        if (onSuccess) onSuccess();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to share file');
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="card modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">Share File with Provider</h2>
          <button onClick={onClose} className="modal-close">×</button>
        </div>

        {loading ? (
          <div className="text-center" style={{ padding: '2rem' }}>
            <div className="spinner" style={{ margin: '0 auto' }}></div>
            <p className="mt-4 text-gray">Loading providers...</p>
          </div>
        ) : (
          <>
            <div className="form-group">
              <label className="form-label" htmlFor="user">Select Provider</label>
              <select
                id="user"
                className="form-input"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
                disabled={sharing}
              >
                <option value="">-- Select a provider --</option>
                {users.map((user) => (
                  <option key={user.id} value={user.id}>
                    {user.name || user.email} {user.name && `(${user.email})`}
                  </option>
                ))}
              </select>
            </div>

            {error && <div className="error-message">{error}</div>}
            {success && <div className="success-message">{success}</div>}

            <div className="flex-end mt-4">
              <button className="btn btn-secondary btn-sm" onClick={onClose} disabled={sharing}>
                Cancel
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleShare}
                disabled={!selectedUserId || sharing || users.length === 0}
              >
                {sharing ? 'Sharing...' : 'Share'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}