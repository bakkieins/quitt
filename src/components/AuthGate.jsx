// src/components/AuthGate.jsx
// ─── Login / Signup Modal ─────────────────────────────────────────────────────
// Zeigt sich wenn der Nutzer nicht eingeloggt ist.
// Clerk übernimmt das gesamte Auth-UI (E-Mail + Google OAuth).

import { SignIn, SignUp, useUser } from '@clerk/clerk-react';
import { useState } from 'react';

const C = {
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: 16 },
  box:     { background: '#fff', borderRadius: 16, padding: 28, maxWidth: 400, width: '100%', boxShadow: '0 8px 32px rgba(0,0,0,0.12)' },
  header:  { textAlign: 'center', marginBottom: 20 },
  icon:    { width: 40, height: 40, borderRadius: 10, background: '#1D4ED8', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 700, margin: '0 auto 10px' },
  title:   { fontSize: 18, fontWeight: 700, color: '#1A1A18', margin: 0 },
  sub:     { fontSize: 13, color: '#78786E', marginTop: 4 },
  toggle:  { textAlign: 'center', fontSize: 13, color: '#78786E', marginTop: 16 },
  link:    { color: '#1D4ED8', cursor: 'pointer', background: 'none', border: 'none', fontFamily: 'inherit', fontSize: 13, textDecoration: 'underline' },
  skip:    { width: '100%', padding: '9px', fontSize: 13, background: 'none', border: '1px solid #E4E4DF', borderRadius: 10, cursor: 'pointer', color: '#78786E', fontFamily: 'inherit', marginTop: 12 },
};

export default function AuthGate({ isDE, onSkip }) {
  const { isSignedIn } = useUser();
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'

  if (isSignedIn) return null;

  return (
    <div style={C.overlay}>
      <div style={C.box}>
        <div style={C.header}>
          <div style={C.icon}>✦</div>
          <p style={C.title}>{isDE ? 'Anmelden' : 'Sign in'}</p>
          <p style={C.sub}>
            {isDE
              ? 'Deine Daten werden sicher gespeichert und sind auf allen Geräten verfügbar.'
              : 'Your data is saved securely and synced across all your devices.'}
          </p>
        </div>

        {mode === 'signin'
          ? <SignIn routing="hash" afterSignInUrl="/" />
          : <SignUp routing="hash" afterSignUpUrl="/" />
        }

        <div style={C.toggle}>
          {mode === 'signin' ? (
            <>
              {isDE ? 'Noch kein Konto? ' : 'No account? '}
              <button style={C.link} onClick={() => setMode('signup')}>
                {isDE ? 'Registrieren' : 'Sign up'}
              </button>
            </>
          ) : (
            <>
              {isDE ? 'Bereits angemeldet? ' : 'Already have an account? '}
              <button style={C.link} onClick={() => setMode('signin')}>
                {isDE ? 'Einloggen' : 'Sign in'}
              </button>
            </>
          )}
        </div>

        {onSkip && (
          <button style={C.skip} onClick={onSkip}>
            {isDE ? 'Erstmal ohne Konto ausprobieren →' : 'Try without an account →'}
          </button>
        )}
      </div>
    </div>
  );
}
