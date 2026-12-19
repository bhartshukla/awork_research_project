import { useState } from 'react';
import { extractApiError } from '../../services/api';
import { isGuestProfile } from '../../services/guestIdentity';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export function ProfilePage() {
  const { user, updateProfilePreferences } = useAuth();
  const { showToast } = useToast();
  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [interests, setInterests] = useState((user?.researchInterests || []).join(', '));
  const [domains, setDomains] = useState((user?.preferredDomains || []).join(', '));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfilePreferences({
        displayName: displayName.trim() || user?.displayName || 'Researcher',
        researchInterests: interests.split(',').map((s) => s.trim()).filter(Boolean),
        preferredDomains: domains.split(',').map((s) => s.trim()).filter(Boolean),
      });
      showToast('Profile updated', 'success');
    } catch (err) {
      showToast(extractApiError(err, 'Failed to update profile'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const roleBadge = !user
    ? { label: 'Guest Researcher', variant: 'blue' as const }
    : isGuestProfile(user)
      ? { label: 'Guest Researcher (local browser identity)', variant: 'blue' as const }
      : user.isDevUser
        ? { label: 'Local Development Account', variant: 'amber' as const }
        : { label: 'Google Authenticated', variant: 'green' as const };

  return (
    <div>
      <PageHeader
        title="Researcher Profile"
        description="Manage your academic profile, interests, and preferred research domains."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Profile' }]}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardContent className="flex flex-col items-center text-center">
            {user?.photoURL ? (
              <img src={user.photoURL} alt={user.displayName || 'User'} className="h-20 w-20 rounded-full object-cover" />
            ) : (
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-700 text-2xl font-bold text-white">
                {(user?.displayName || 'R').charAt(0).toUpperCase()}
              </div>
            )}
            <h2 className="mt-4 text-lg font-semibold">{user?.displayName || 'Researcher'}</h2>
            <p className="text-sm text-slate-500">{user?.email || 'No email'}</p>
            <div className="mt-3">
              <Badge variant={roleBadge.variant}>{roleBadge.label}</Badge>
            </div>
            <p className="mt-4 text-xs text-slate-400">
              Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'Today'}
            </p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Academic Preferences</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <Input label="Full Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              <Input
                label="Research Interests (comma-separated)"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="LLM Evaluation, Information Retrieval, Scientific NLP"
              />
              <Input
                label="Preferred Research Domains (comma-separated)"
                value={domains}
                onChange={(e) => setDomains(e.target.value)}
                placeholder="Computer Science, Bioinformatics"
              />
              <Button type="submit" loading={saving}>Save Profile</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

