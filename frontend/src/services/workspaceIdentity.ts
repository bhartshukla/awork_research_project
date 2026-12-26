export interface WorkspaceIdentity {
  uid: string;
  name: string;
  email: string;
  mode: 'local-guest' | 'configured';
  createdAt: string;
}

const STORAGE_KEY = 'awork.workspace.identity.v1';

function randomId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `guest-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function createGuestIdentity(): WorkspaceIdentity {
  const suffix = randomId().replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);
  return {
    uid: `guest-${suffix}`,
    name: 'Guest Researcher',
    email: 'guest@awork.local',
    mode: 'local-guest',
    createdAt: new Date().toISOString(),
  };
}

export function getWorkspaceIdentity(): WorkspaceIdentity {
  if (typeof window === 'undefined') {
    return createGuestIdentity();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<WorkspaceIdentity>;
      if (
        typeof parsed.uid === 'string' &&
        parsed.uid.trim() &&
        parsed.uid.length <= 60 &&
        !parsed.uid.includes(':')
      ) {
        return {
          uid: parsed.uid,
          name:
            typeof parsed.name === 'string' && parsed.name.trim()
              ? parsed.name
              : 'Guest Researcher',
          email:
            typeof parsed.email === 'string' && parsed.email.trim()
              ? parsed.email
              : 'guest@awork.local',
          mode: parsed.mode === 'configured' ? 'configured' : 'local-guest',
          createdAt:
            typeof parsed.createdAt === 'string'
              ? parsed.createdAt
              : new Date().toISOString(),
        };
      }
    }
  } catch {
    /* fall through to a fresh identity */
  }
  const identity = createGuestIdentity();
  saveWorkspaceIdentity(identity);
  return identity;
}

export function saveWorkspaceIdentity(identity: WorkspaceIdentity): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(identity));
  } catch {
    /* identity remains usable for this tab even if storage is blocked */
  }
}

export function rotateWorkspaceIdentity(): WorkspaceIdentity {
  const next = createGuestIdentity();
  saveWorkspaceIdentity(next);
  return next;
}

/**
 * The backend accepts clearly separated `dev-local:` tokens only outside
 * production and only when Firebase is unconfigured. Configured production
 * deployments must supply a real identity token through this same hook.
 */
export function workspaceAuthHeader(identity: WorkspaceIdentity = getWorkspaceIdentity()): string {
  if (identity.mode === 'configured') {
    return `Bearer ${identity.uid}`;
  }
  const safeName = identity.name.replace(/[:\n\r]/g, ' ').trim() || 'Guest Researcher';
  const safeEmail = identity.email.replace(/[:\n\r]/g, ' ').trim() || 'guest@awork.local';
  return `Bearer dev-local:${identity.uid}:${safeEmail}:${safeName}`;
}
