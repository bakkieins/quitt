// src/components/SyncBanner.jsx
// ─── Sync-Status Banner ───────────────────────────────────────────────────────
// Zeigt an ob der Nutzer eingeloggt ist, ob gerade synchronisiert wird,
// oder ob er im lokalen Modus arbeitet (Daten können verloren gehen).

import { useUser } from '@clerk/clerk-react';

const styles = {
  base:    { fontSize: 12, fontWeight: 500, padding: '6px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  warn:    { background: '#FFFBEB', color: '#B45309', borderBottom: '1px solid #FDE68A' },
  ok:      { background: '#F0FDF4', color: '#15803D', borderBottom: '1px solid #BBF7D0' },
  syncing: { background: '#EFF6FF', color: '#1D4ED8', borderBottom: '1px solid #BFDBFE' },
  btn:     { background: 'none', border: '1px solid currentColor', borderRadius: 6, padding: '2px 8px', fontSize: 11, cursor: 'pointer', fontFamily: 'inherit', color: 'inherit' },
};

export default function SyncBanner({ isDE, syncing, onLogin, onLogout }) {
  const { isSignedIn, user } = useUser();

  if (syncing) return (
    <div style={{ ...styles.base, ...styles.syncing }}>
      <span>⟳ {isDE ? 'Synchronisiere…' : 'Syncing…'}</span>
    </div>
  );

  if (isSignedIn) return (
    <div style={{ ...styles.base, ...styles.ok }}>
      <span>✓ {isDE ? 'Angemeldet' : 'Signed in'} · {user?.primaryEmailAddress?.emailAddress}</span>
      <button style={styles.btn} onClick={onLogout}>{isDE ? 'Abmelden' : 'Sign out'}</button>
    </div>
  );

  return (
    <div style={{ ...styles.base, ...styles.warn }}>
      <span>⚠ {isDE ? 'Nicht angemeldet — Daten nur lokal gespeichert' : 'Not signed in — data stored locally only'}</span>
      <button style={styles.btn} onClick={onLogin}>{isDE ? 'Anmelden' : 'Sign in'}</button>
    </div>
  );
}
