import React, { useEffect, useState } from 'react';
import { Shield, UserPlus, Activity } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingState, ErrorBanner, SuccessBanner, Badge } from '../components/StatusStates';

export function AdminDashboard() {
  const [overview, setOverview] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [newUser, setNewUser] = useState({ full_name: '', email: '', password: '', role: 'faculty', register_number: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [oRes, uRes, lRes] = await Promise.all([
        api('/analytics/admin'),
        api<{ users: any[] }>('/admin/users'),
        api<{ logs: any[] }>('/admin/audit-logs'),
      ]);
      setOverview(oRes);
      setUsers(uRes.users);
      setLogs(lRes.logs);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api('/admin/users', { method: 'POST', body: JSON.stringify(newUser) });
      setSuccess(`Created ${newUser.role} account: ${newUser.email}`);
      setNewUser({ full_name: '', email: '', password: '', role: 'faculty', register_number: '' });
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const updateUser = async (id: number, patch: any) => {
    setError('');
    try {
      await api(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      setSuccess('User updated.');
      load();
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingState label="Loading Administrator console..." />;

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-quantum-500">
          <Shield className="h-4 w-4" /> System Administration
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight mt-0.5">Admin Console — Users, Roles & Audit Logs</h1>
      </div>

      {error && <ErrorBanner message={error} />}
      {success && <SuccessBanner message={success} />}

      {/* Counts */}
      {overview && (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
          {Object.entries(overview.counts).map(([k, v]: [string, any]) => (
            <div key={k} className="glass-card p-4">
              <div className="text-[11px] uppercase font-semibold text-slate-500">{k.replace('_', ' ')}</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-quantum-500">{v}</div>
            </div>
          ))}
        </div>
      )}

      {/* Create user */}
      <form onSubmit={createUser} className="glass-card p-5 space-y-3">
        <h2 className="text-sm font-bold flex items-center gap-1.5"><UserPlus className="h-4 w-4 text-emerald-500" /> Create User Account</h2>
        <div className="grid gap-3 sm:grid-cols-5">
          <input required value={newUser.full_name} onChange={(e) => setNewUser({ ...newUser, full_name: e.target.value })} placeholder="Full Name" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <input required type="email" value={newUser.email} onChange={(e) => setNewUser({ ...newUser, email: e.target.value })} placeholder="Email" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <input required type="password" minLength={6} value={newUser.password} onChange={(e) => setNewUser({ ...newUser, password: e.target.value })} placeholder="Password (6+)" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs" />
          <select value={newUser.role} onChange={(e) => setNewUser({ ...newUser, role: e.target.value })} className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-3 py-2 text-xs">
            <option value="student">Student</option>
            <option value="faculty">Faculty</option>
            <option value="admin">Admin</option>
          </select>
          <button type="submit" className="rounded-xl bg-quantum-600 hover:bg-quantum-500 px-4 py-2 text-xs font-bold text-neutral-950">Create User</button>
        </div>
      </form>

      {/* Users table */}
      <div className="glass-card p-5 overflow-x-auto">
        <h2 className="text-sm font-bold mb-3">Registered Users ({users.length})</h2>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-yellow-200 dark:border-yellow-900/60 text-slate-500 uppercase text-[10px]">
            <tr>
              <th className="py-2 pr-4">User</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-2.5 pr-4">
                  <div className="font-bold">{u.full_name}</div>
                  <div className="text-[11px] text-slate-500">{u.email}</div>
                </td>
                <td className="py-2.5 pr-4">
                  <select value={u.role} onChange={(e) => updateUser(u.id, { role: e.target.value })} className="rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent px-2 py-1 text-xs">
                    <option value="student">student</option>
                    <option value="faculty">faculty</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
                <td className="py-2.5 pr-4">
                  <Badge tone={u.is_active ? 'green' : 'rose'}>{u.is_active ? 'Active' : 'Disabled'}</Badge>
                </td>
                <td className="py-2.5 pr-4">
                  <button onClick={() => updateUser(u.id, { is_active: !u.is_active })} className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
                    {u.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit logs */}
      <div className="glass-card p-5 space-y-2 max-h-80 overflow-y-auto">
        <h2 className="text-sm font-bold flex items-center gap-1.5"><Activity className="h-4 w-4 text-amber-500" /> Security & Activity Audit Log</h2>
        {logs.map((l) => (
          <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800/60 py-2 text-xs">
            <div>
              <Badge tone="blue">{l.action}</Badge>{' '}
              <span className="font-medium">{l.actor_name || 'System'}</span>{' '}
              <span className="text-slate-500">→ {l.entity_type} #{l.entity_id || '—'}</span>
            </div>
            <span className="font-mono text-[10px] text-slate-400">{new Date(l.created_at + 'Z').toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
