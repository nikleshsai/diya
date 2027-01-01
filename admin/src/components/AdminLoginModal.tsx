import { useState, type FormEvent } from 'react';
import { Lock, LogIn, X } from 'lucide-react';
import { loginAdminBackend, type AdminSessionUser } from '../services/adminApi';

interface AdminLoginModalProps {
  open: boolean;
  allowDismiss?: boolean;
  onClose: () => void;
  onSuccess: (token: string, admin: AdminSessionUser) => void;
}

export function AdminLoginModal({
  open,
  allowDismiss = true,
  onClose,
  onSuccess,
}: AdminLoginModalProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { accessToken, admin } = await loginAdminBackend(email.trim(), password);
      onSuccess(accessToken, admin);
      setPassword('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#28231F]/50 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Admin Sign In"
        className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[#B08D57]/55 bg-[#F8F5EF] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#D9C7AD]/70 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#722F43] text-[#F8F5EF]">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <p className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#B08D57]">
                Diya Boutique Atelier
              </p>
              <h2 className="font-editorial text-[24px] font-normal leading-tight text-[#28231F]">
                Admin Sign In
              </h2>
            </div>
          </div>
          {allowDismiss && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#D9C7AD] bg-white text-[#28231F]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#C51E32]/35 bg-[#C51E32]/10 px-4 py-2.5 text-xs font-medium text-[#9B111E]"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="admin-login-email" className="mb-1 block text-xs font-semibold text-[#28231F]/80">
              Admin Email
            </label>
            <input
              id="admin-login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@diyaboutique.com"
              className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-sm text-[#28231F] focus:border-[#B08D57] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="admin-login-password" className="mb-1 block text-xs font-semibold text-[#28231F]/80">
              Password
            </label>
            <input
              id="admin-login-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter Supabase password"
              className="w-full rounded-xl border border-[#D9C7AD] bg-white px-3.5 py-2.5 text-sm text-[#28231F] focus:border-[#B08D57] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            {allowDismiss && (
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-full border border-[#D9C7AD] bg-white px-4 py-2 text-xs font-medium text-[#28231F]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#722F43] px-5 py-2 text-xs font-semibold text-[#F8F5EF] hover:bg-[#5c2334] disabled:opacity-60"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
