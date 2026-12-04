import { useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { focusRing } from '../components/ui';
import { Icon } from '../components/icons';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccounts {
  accounts: {
    id: {
      initialize: (options: {
        client_id: string;
        callback: (response: GoogleCredentialResponse) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: Record<string, string | number | boolean>,
      ) => void;
    };
  };
}

declare global {
  interface Window {
    google?: GoogleAccounts;
    __careerosGoogleInit?: boolean;
  }
}

let scriptPromise: Promise<void> | null = null;

const loadGoogleScript = (): Promise<void> => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Google sign-in could not be loaded.'));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
};

export function GoogleButton({
  clientId,
  onCredential,
  disabled,
  label = 'continue_with',
}: {
  clientId: string | null;
  onCredential: (credential: string) => void;
  disabled?: boolean;
  label?: 'continue_with' | 'signup_with' | 'signin_with';
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');

  useEffect(() => {
    if (!clientId || disabled || !containerRef.current) return;
    let cancelled = false;
    setStatus('loading');
    loadGoogleScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.google?.accounts?.id) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) callbackRef.current(response.credential);
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        containerRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(containerRef.current, {
          type: 'standard',
          theme: 'filled_black',
          size: 'large',
          shape: 'pill',
          text: label,
          logo_alignment: 'left',
          width: 340,
        });
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, disabled, label]);

  if (!clientId) {
    return (
      <button
        type="button"
        disabled
        className={cn(
          'flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-white/10 bg-white/[0.04] text-[13px] font-medium text-zinc-400',
          focusRing,
        )}
        title="Add a Google OAuth Client ID to activate this button"
        aria-label="Continue with Google (not configured yet)"
      >
        <GoogleGlyph />
        Continue with Google
        <span className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-zinc-400">
          setup needed
        </span>
      </button>
    );
  }

  return (
    <div className="flex min-h-11 w-full items-center justify-center">
      {status === 'failed' ? (
        <p role="alert" className="text-center text-[12px] text-rose-300">
          Google sign-in could not load. Use Manus sign-in below.
        </p>
      ) : null}
      <div ref={containerRef} className={cn('w-full max-w-[340px]', status !== 'ready' && 'hidden')} />
      {status !== 'ready' && status !== 'failed' ? (
        <span className="flex items-center gap-2 text-[12.5px] text-zinc-400">
          <Icon name="refresh" size={14} className="animate-spin" />
          Loading Google sign-in…
        </span>
      ) : null}
    </div>
  );
}

function GoogleGlyph() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
