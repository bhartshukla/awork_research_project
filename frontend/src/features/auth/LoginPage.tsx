import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Terminal } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Card, CardContent } from '../../components/ui/Card';

export function LoginPage() {
  const { user, loading, error, isFirebaseConfigured, signInWithGoogle, signInDevMode } = useAuth();
  const navigate = useNavigate();
  const [devName, setDevName] = useState('Dr. Alex Rivera');
  const [devEmail, setDevEmail] = useState('researcher@awork.local');

  useEffect(() => {
    if (user && !loading) {
      navigate('/dashboard', { replace: true });
    }
  }, [user, loading, navigate]);

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12 dark:bg-slate-950">
      <div className="mx-auto w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to AWORK.RE
        </Link>

        <Card>
          <CardContent className="p-6 sm:p-8">
            <div className="mb-6 text-center">
              <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-sm font-bold text-white">
                AW
              </div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Sign in to AWORK.RE
              </h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Research Smarter. Discover Deeper. Create Better.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200">
                {error}
              </div>
            )}

            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={signInWithGoogle}
              disabled={!isFirebaseConfigured}
            >
              <ShieldCheck className="h-4 w-4 text-blue-700" />
              Continue with Google
            </Button>

            {!isFirebaseConfigured && (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/60 dark:bg-amber-950/30">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-300">
                  <Terminal className="h-4 w-4" />
                  Local Development Mode
                </div>
                <p className="mt-1 text-xs text-amber-800 dark:text-amber-200/80">
                  Firebase credentials are not configured yet. Use this local development adapter to test the workspace locally. Production requires real Google Sign-In.
                </p>
                <div className="mt-3 space-y-2.5">
                  <Input
                    label="Developer Name"
                    value={devName}
                    onChange={(e) => setDevName(e.target.value)}
                  />
                  <Input
                    label="Developer Email"
                    value={devEmail}
                    onChange={(e) => setDevEmail(e.target.value)}
                  />
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full"
                    onClick={() => signInDevMode(devName, devEmail)}
                  >
                    Enter Local Workspace
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

