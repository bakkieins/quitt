// src/lib/auth.js
// ─── Clerk ↔ Supabase JWT Bridge ─────────────────────────────────────────────
// Clerk gibt uns einen JWT. Wir leiten ihn an Supabase weiter damit RLS funktioniert.
// Clerk muss dafür als "Third-party auth provider" in Supabase konfiguriert sein:
// Supabase > Authentication > Sign In / Up > Third Party > Add > Clerk
// Clerk > JWT Templates > New Template "supabase" mit: { "sub": "{{user.id}}" }

import { useUser, useAuth } from '@clerk/clerk-react';
import { useEffect, useRef } from 'react';
import { setSupabaseToken } from './supabase';

// Hook: hält Supabase-Token frisch wenn Clerk-Session sich ändert
export function useSupabaseAuth() {
  const { isSignedIn, isLoaded } = useUser();
  const { getToken }             = useAuth();
  const intervalRef              = useRef(null);

  useEffect(() => {
    if (!isLoaded) return;

    const syncToken = async () => {
      if (isSignedIn) {
        // "supabase" ist der Name des JWT-Templates das du in Clerk anlegst
        const token = await getToken({ template: 'supabase' }).catch(() => null);
        if (token) setSupabaseToken(token);
      } else {
        setSupabaseToken(null);
      }
    };

    syncToken();
    // Token alle 55 Sekunden auffrischen (Clerk-Token läuft nach 60s ab)
    intervalRef.current = setInterval(syncToken, 55_000);
    return () => clearInterval(intervalRef.current);
  }, [isSignedIn, isLoaded, getToken]);

  return { isSignedIn, isLoaded };
}
