export function workspacePath(sessionId: string, options: { view?: string; paper?: string; gap?: string } = {}): string {
  const params = new URLSearchParams({ session: sessionId });
  for (const [key, value] of Object.entries(options)) {
    if (value && (key !== 'view' || value !== 'overview')) params.set(key, value);
  }
  return `/research/workspace?${params}`;
}
