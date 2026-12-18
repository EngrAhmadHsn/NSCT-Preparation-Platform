'use client';

import { useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { useAuth } from './AuthProvider';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';

export function AuthButton({ programmes = [] }: { programmes?: string[] }) {
  const { user, profile, loading, configured, signInWithGoogle, signOut, updateProfile } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!configured) return null;
  if (loading) return <span role="status" className="sr-only">Checking account…</span>;

  async function run(action: () => Promise<void>, message: string) {
    setBusy(true);
    setError('');
    try {
      await action();
      setOpen(false);
    } catch {
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  if (!user) return <>
    <Button size="sm" variant="outline" disabled={busy} onClick={() => void run(signInWithGoogle, 'Google sign-in is unavailable. You can keep studying as a guest.')}>
      <LogIn aria-hidden="true" className="hidden sm:block" /> Sign in
    </Button>
    {error && <p role="alert" className="absolute inset-x-4 top-full border bg-card p-3 text-sm text-destructive">{error}</p>}
  </>;

  const initials = profile?.full_name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || 'N';
  return <Dialog open={open} onOpenChange={next => { setOpen(next); setError(''); }}>
    <DialogTrigger asChild>
      <Button size="icon" variant="outline" className="rounded-full text-sm" aria-label="Open profile">{initials}</Button>
    </DialogTrigger>
    <DialogContent key={user.id}>
      <DialogHeader className="pr-8">
        <DialogTitle>{profile?.full_name ?? 'Your profile'}</DialogTitle>
        <DialogDescription>New signed-in mock scores can appear with your name, avatar and exam programme on the public leaderboard.</DialogDescription>
      </DialogHeader>
      {profile ? <form className="grid min-w-0 gap-4" onSubmit={event => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        void run(() => updateProfile({
          programme: String(data.get('programme') ?? '').trim() || null,
          roll_no: String(data.get('roll_no') ?? '').trim() || null,
          show_roll_no_publicly: data.has('public_roll'),
        }), 'Could not save your profile. Check your connection and try again.');
      }}>
        <div className="grid min-w-0 gap-1">
          <Label htmlFor="profile-programme">Programme (optional)</Label>
          <select id="profile-programme" name="programme" className="min-h-11 w-full rounded-md border border-input bg-card px-2" defaultValue={profile.programme ?? ''}>
            <option value="">Not specified</option>
            {profile.programme && !programmes.includes(profile.programme) && <option>{profile.programme}</option>}
            {programmes.map(name => <option key={name}>{name}</option>)}
          </select>
        </div>
        <div className="grid gap-2">
          <Label htmlFor="profile-roll">Roll number (optional)</Label>
          <Input id="profile-roll" name="roll_no" maxLength={40} defaultValue={profile.roll_no ?? ''} />
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" name="public_roll" className="size-4 accent-primary" defaultChecked={profile.show_roll_no_publicly} />
            Show my roll number on the public leaderboard
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy}>Save profile</Button>
          <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
        </div>
      </form> : <p role="status" className="text-sm">Profile unavailable. You can still study on this device.</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Button variant="ghost" className="justify-self-start" disabled={busy} onClick={() => void run(signOut, 'Could not sign out. Check your connection and try again.')}><LogOut /> Sign out</Button>
    </DialogContent>
  </Dialog>;
}
