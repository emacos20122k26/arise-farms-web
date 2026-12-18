import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api';
import LegalPageLayout from './LegalPageLayout';
import './NetworkAccess.css';

function copyText(value, setNotice) {
  if (!value) return;
  navigator.clipboard.writeText(value)
    .then(() => setNotice('Copied to clipboard.'))
    .catch(() => setNotice('Clipboard access is unavailable.'));
}

function NetworkAccess() {
  const [status, setStatus] = useState(null);
  const [access, setAccess] = useState('checking');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const refreshStatus = useCallback(async () => {
    setError('');
    setNotice('');
    try {
      const current = await apiRequest('/api/auth/me');
      if (current.user.role !== 'ADMIN') {
        setAccess('denied');
        setStatus(null);
        return;
      }
      setAccess('granted');
      setStatus(await apiRequest('/api/network/status'));
    } catch (requestError) {
      if (requestError.message === 'Authentication required') {
        setAccess('denied');
      } else {
        setAccess('error');
        setError(requestError.message);
      }
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      refreshStatus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshStatus]);

  if (access === 'checking') {
    return (
      <LegalPageLayout title="Network Access" description="Checking administrator access and local host status.">
        <p role="status">Loading network status...</p>
      </LegalPageLayout>
    );
  }

  if (access === 'denied') {
    return (
      <LegalPageLayout title="Network Access" description="Administrator-only local hosting information.">
        <aside className="network-access-error" role="alert">
          Administrator authentication is required. LAN access does not grant administrator privileges.
        </aside>
      </LegalPageLayout>
    );
  }

  return (
    <LegalPageLayout
      title="Network Access"
      description="Local network URLs and hosting status for this laptop."
    >
      {access === 'error' && <p className="network-access-error" role="alert">{error}</p>}
      {status && (
        <div className="network-access-content">
          {status.securityWarning && (
            <aside className="network-access-warning" role="alert">{status.securityWarning}</aside>
          )}
          <div className="network-status-grid">
            <div><span>Hosting status</span><strong>{status.hostingStatus}</strong></div>
            <div><span>Database</span><strong>{status.databaseStatus}</strong></div>
            <div><span>Connection</span><strong>{status.connectionStatus}</strong></div>
            <div><span>Active sessions</span><strong>{status.activeApplicationSessions}</strong></div>
          </div>

          <div className="network-url-grid">
            <div className="network-url-card">
              <span>Storefront LAN URL</span>
              <code>{status.frontendUrl ?? 'No private IPv4 address detected'}</code>
              <button type="button" onClick={() => copyText(status.frontendUrl, setNotice)}>Copy storefront URL</button>
            </div>
            <div className="network-url-card">
              <span>API LAN URL</span>
              <code>{status.apiUrl ?? 'No private IPv4 address detected'}</code>
              <button type="button" onClick={() => copyText(status.apiUrl, setNotice)}>Copy API URL</button>
            </div>
          </div>

          <dl className="network-details">
            <div><dt>Host computer</dt><dd>{status.hostname}</dd></div>
            <div><dt>Active network adapter</dt><dd>{status.adapter ?? 'Not detected'}</dd></div>
            <div><dt>Private IPv4</dt><dd>{status.ipv4 ?? 'Not detected'}</dd></div>
            <div><dt>Frontend port</dt><dd>{status.frontendPort}</dd></div>
            <div><dt>Backend port</dt><dd>{status.backendPort}</dd></div>
            <div><dt>Windows network category</dt><dd>{status.windowsNetworkCategory ?? 'unknown'}</dd></div>
          </dl>

          <div className="network-clients">
            <h2>Recent application connections</h2>
            {status.clients.length === 0 ? (
              <p>No recent application connections have been observed.</p>
            ) : (
              <ul>
                {status.clients.map((client) => (
                  <li key={client.clientIp}>
                    <strong>{client.clientIp}</strong>
                    <span>Connected: {new Date(client.connectedAt).toLocaleString()}</span>
                    <span>Last request: {new Date(client.lastRequestAt).toLocaleString()}</span>
                    <span>Authenticated: {client.authenticated ? 'Yes' : 'No'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="network-hosting-actions">
            <button type="button" onClick={refreshStatus}>Refresh network status</button>
          </div>
          <p className="network-hosting-note">
            Start and stop hosting from the two terminal workflows for the API and Vite. This page observes
            the running processes and does not expose remote process-control operations.
          </p>
          {notice && <p role="status">{notice}</p>}
        </div>
      )}
    </LegalPageLayout>
  );
}

export default NetworkAccess;
