import React, { useEffect, useState, useCallback } from 'react';
import { userService, UserResponse, CreateUserInput, UpdateUserInput } from '../../services/user-service';
import { cycleService, CycleSummary, CreateCycleInput, CycleProgressEntry } from '../../services/cycle-service';
import { ideaService, IdeaSummary } from '../../services/idea-service';
import { categoryService, Category, CreateCategoryInput, UpdateCategoryInput } from '../../services/category-service';
import { auditService, AuditLogEntry, AuditQueryParams } from '../../services/audit-service';

type Role = 'employee' | 'panel_member' | 'admin';
type AdminTab = 'users' | 'cycles' | 'categories' | 'audit';
const ROLE_LABELS: Record<Role, string> = { employee: 'Employee', panel_member: 'Panel Member', admin: 'Administrator' };
const CYCLE_STATUS_LABELS: Record<string, string> = { scheduled: 'Scheduled', open: 'Open', closed: 'Closed', archived: 'Archived' };

const AUDIT_ACTION_TYPES = [
  'user.created', 'user.updated', 'user.deleted', 'user.role_changed',
  'user.deactivated', 'user.reactivated', 'cycle.created', 'cycle.opened',
  'cycle.closed', 'cycle.archived', 'score.unlocked', 'recognition.awarded',
  'category.created', 'category.updated', 'category.deactivated',
];

function validatePassword(pw: string): string | null {
  if (pw.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(pw)) return 'Password must contain at least one uppercase letter.';
  if (!/[0-9]/.test(pw)) return 'Password must contain at least one number.';
  return null;
}

function todayMinus(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// ── UserModal ─────────────────────────────────────────────────────────────────

interface UserModalProps {
  mode: 'create' | 'edit';
  initial?: UserResponse;
  onClose: () => void;
  onSaved: () => void;
}

function UserModal({ mode, initial, onClose, onSaved }: UserModalProps): React.ReactElement {
  const [name, setName] = useState(initial?.name ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [department, setDepartment] = useState(initial?.department ?? '');
  const [role, setRole] = useState<Role>(initial?.role ?? 'employee');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === 'create') {
      const pwErr = validatePassword(password);
      if (pwErr) { setError(pwErr); return; }
    } else if (password) {
      const pwErr = validatePassword(password);
      if (pwErr) { setError(pwErr); return; }
    }
    setSaving(true);
    try {
      if (mode === 'create') {
        await userService.createUser({ name, email, department, role, password } as CreateUserInput);
      } else {
        const input: UpdateUserInput = { name, department, role };
        if (password) input.password = password;
        await userService.updateUser(initial!.userId, input);
      }
      onSaved();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'An error occurred.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="user-modal-title"
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
      <div style={{ background: '#fff', borderRadius: '8px', padding: '2rem', width: '100%', maxWidth: '480px', boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}>
        <h2 id="user-modal-title" style={{ marginTop: 0 }}>{mode === 'create' ? 'Create User' : 'Edit User'}</h2>
        {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
        <form onSubmit={handleSave}>
          {[
            { id: 'name', label: 'Name', value: name, set: setName, type: 'text', required: true },
            { id: 'email', label: 'Email', value: email, set: setEmail, type: 'email', required: mode === 'create', disabled: mode === 'edit' },
            { id: 'department', label: 'Department', value: department, set: setDepartment, type: 'text', required: true },
          ].map(({ id, label, value, set, type, required, disabled }) => (
            <div key={id} style={{ marginBottom: '1rem' }}>
              <label htmlFor={id} style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>{label}</label>
              <input id={id} type={type} value={value} onChange={(e) => set(e.target.value)}
                required={required} disabled={disabled}
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box' }} />
            </div>
          ))}
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="role" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Role</label>
            <select id="role" value={role} onChange={(e) => setRole(e.target.value as Role)}
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px' }}>
              {(Object.entries(ROLE_LABELS) as [Role, string][]).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="password" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>
              Password {mode === 'edit' && <span style={{ fontWeight: 400, color: '#6b7280' }}>(leave blank to keep current)</span>}
            </label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
              required={mode === 'create'}
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} disabled={saving}
              style={{ padding: '0.5rem 1.25rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={saving}
              style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: saving ? 'not-allowed' : 'pointer' }}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── CreateCycleModal ──────────────────────────────────────────────────────────

interface CreateCycleModalProps {
  onClose: () => void;
  onSaved: () => void;
}

function CreateCycleModal({ onClose, onSaved }: CreateCycleModalProps): React.ReactElement {
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [submittedIdeas, setSubmittedIdeas] = useState<IdeaSummary[]>([]);
  const [panelMembers, setPanelMembers] = useState<UserResponse[]>([]);
  const [selectedIdeaIds, setSelectedIdeaIds] = useState<string[]>([]);
  const [selectedPanelIds, setSelectedPanelIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      ideaService.listIdeas({ limit: 100 }),
      userService.listUsers(1, 100),
    ]).then(([ideasRes, usersRes]) => {
      setSubmittedIdeas(ideasRes.items.filter((i) => i.status === 'submitted'));
      setPanelMembers(usersRes.users.filter((u) => u.role === 'panel_member' && u.status === 'active'));
    }).catch(() => setError('Failed to load ideas or users.'));
  }, []);

  function toggleIdea(id: string) {
    setSelectedIdeaIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }

  function togglePanel(id: string) {
    setSelectedPanelIds((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (selectedIdeaIds.length === 0) { setError('Select at least one idea.'); return; }
    if (selectedPanelIds.length === 0) { setError('Select at least one panel member.'); return; }
    setSaving(true);
    setError(null);
    try {
      const input: CreateCycleInput = { name, startDate, endDate, ideaIds: selectedIdeaIds, panelMemberIds: selectedPanelIds };
      await cycleService.createCycle(input);
      onSaved();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Failed to create cycle.');
    } finally {
      setSaving(false);
    }
  }

  const checkboxStyle = { marginRight: '0.5rem' };
  const listStyle: React.CSSProperties = { maxHeight: '160px', overflowY: 'auto', border: '1px solid #d1d5db', borderRadius: '4px', padding: '0.5rem' };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="cycle-modal-title"
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
      <div style={{ background: '#fff', borderRadius: '8px', padding: '2rem', width: '100%', maxWidth: '560px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}>
        <h2 id="cycle-modal-title" style={{ marginTop: 0 }}>Create Evaluation Cycle</h2>
        {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
        <form onSubmit={handleSave}>
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="cycle-name" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Cycle Name</label>
            <input id="cycle-name" type="text" value={name} onChange={(e) => setName(e.target.value)} required
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box' }} />
          </div>
          <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
            <div style={{ flex: 1 }}>
              <label htmlFor="start-date" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Start Date</label>
              <input id="start-date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label htmlFor="end-date" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>End Date</label>
              <input id="end-date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box' }} />
            </div>
          </div>
          <div style={{ marginBottom: '1rem' }}>
            <p style={{ fontWeight: 500, marginBottom: '0.5rem' }}>Ideas to Evaluate ({selectedIdeaIds.length} selected)</p>
            <div style={listStyle} role="group" aria-label="Select ideas">
              {submittedIdeas.length === 0 && <p style={{ color: '#6b7280', margin: 0, fontSize: '0.875rem' }}>No submitted ideas available.</p>}
              {submittedIdeas.map((idea) => (
                <label key={idea.ideaId} style={{ display: 'flex', alignItems: 'center', padding: '0.25rem 0', cursor: 'pointer' }}>
                  <input type="checkbox" checked={selectedIdeaIds.includes(idea.ideaId)} onChange={() => toggleIdea(idea.ideaId)} style={checkboxStyle} />
                  {idea.title}
                </label>
              ))}
            </div>
          </div>
          <div style={{ marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 500, marginBottom: '0.5rem' }}>Panel Members ({selectedPanelIds.length} selected)</p>
            <div style={listStyle} role="group" aria-label="Select panel members">
              {panelMembers.length === 0 && <p style={{ color: '#6b7280', margin: 0, fontSize: '0.875rem' }}>No active panel members available.</p>}
              {panelMembers.map((u) => (
                <label key={u.userId} style={{ display: 'flex', alignItems: 'center', padding: '0.25rem 0', cursor: 'pointer' }}>
                  <input type="checkbox" checked={selectedPanelIds.includes(u.userId)} onChange={() => togglePanel(u.userId)} style={checkboxStyle} />
                  {u.name} ({u.department})
                </label>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} disabled={saving}
              style={{ padding: '0.5rem 1.25rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={saving}
              style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: saving ? 'not-allowed' : 'pointer' }}>
              {saving ? 'Creating…' : 'Create Cycle'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── CycleProgressModal ────────────────────────────────────────────────────────

interface CycleProgressModalProps {
  cycle: CycleSummary;
  onClose: () => void;
}

function CycleProgressModal({ cycle, onClose }: CycleProgressModalProps): React.ReactElement {
  const [progress, setProgress] = useState<CycleProgressEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    cycleService.getCycleProgress(cycle.cycleId)
      .then(setProgress)
      .finally(() => setIsLoading(false));
  }, [cycle.cycleId]);

  const panelMemberIds = [...new Set(progress.map((p) => p.panelMemberId))];
  const ideaIds = [...new Set(progress.map((p) => p.ideaId))];

  function getStatus(panelMemberId: string, ideaId: string): 'submitted' | 'pending' {
    return progress.find((p) => p.panelMemberId === panelMemberId && p.ideaId === ideaId)?.status ?? 'pending';
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="progress-modal-title"
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
      <div style={{ background: '#fff', borderRadius: '8px', padding: '2rem', width: '100%', maxWidth: '700px', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}>
        <h2 id="progress-modal-title" style={{ marginTop: 0 }}>Cycle Progress — {cycle.name}</h2>
        {isLoading ? (
          <p aria-live="polite">Loading progress…</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', width: '100%' }} aria-label="Scoring progress matrix">
              <thead>
                <tr>
                  <th scope="col" style={{ padding: '0.5rem 0.75rem', borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>Panel Member</th>
                  {ideaIds.map((id) => (
                    <th key={id} scope="col" style={{ padding: '0.5rem 0.75rem', borderBottom: '2px solid #e5e7eb', textAlign: 'center', fontSize: '0.75rem' }}>
                      {id.slice(0, 8)}…
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {panelMemberIds.map((pmId) => (
                  <tr key={pmId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                    <th scope="row" style={{ padding: '0.5rem 0.75rem', fontWeight: 400, textAlign: 'left', fontSize: '0.875rem' }}>
                      {pmId.slice(0, 8)}…
                    </th>
                    {ideaIds.map((ideaId) => {
                      const st = getStatus(pmId, ideaId);
                      return (
                        <td key={ideaId} style={{ padding: '0.5rem 0.75rem', textAlign: 'center' }}>
                          <span aria-label={st === 'submitted' ? 'Submitted' : 'Pending'}
                            style={{ fontSize: '1rem' }}>{st === 'submitted' ? '✓' : '○'}</span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div style={{ marginTop: '1.5rem', textAlign: 'right' }}>
          <button onClick={onClose}
            style={{ padding: '0.5rem 1.25rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ── CategoryModal ─────────────────────────────────────────────────────────────

interface CategoryModalProps {
  mode: 'create' | 'edit';
  initial?: Category;
  onClose: () => void;
  onSaved: () => void;
}

function CategoryModal({ mode, initial, onClose, onSaved }: CategoryModalProps): React.ReactElement {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim()) { setError('Name is required.'); return; }
    if (name.length > 100) { setError('Name must be 100 characters or fewer.'); return; }
    if (description.length > 500) { setError('Description must be 500 characters or fewer.'); return; }
    setSaving(true);
    try {
      const input: CreateCategoryInput | UpdateCategoryInput = { name: name.trim(), description: description || undefined };
      if (mode === 'create') {
        await categoryService.createCategory(input as CreateCategoryInput);
      } else {
        await categoryService.updateCategory(initial!.categoryId, input);
      }
      onSaved();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'An error occurred.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="cat-modal-title"
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
      <div style={{ background: '#fff', borderRadius: '8px', padding: '2rem', width: '100%', maxWidth: '440px', boxShadow: '0 4px 24px rgba(0,0,0,0.15)' }}>
        <h2 id="cat-modal-title" style={{ marginTop: 0 }}>{mode === 'create' ? 'Create Category' : 'Edit Category'}</h2>
        {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem', fontSize: '0.875rem' }}>{error}</div>}
        <form onSubmit={handleSave}>
          <div style={{ marginBottom: '1rem' }}>
            <label htmlFor="cat-name" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>Name</label>
            <input id="cat-name" type="text" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100}
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box' }} />
          </div>
          <div style={{ marginBottom: '1.5rem' }}>
            <label htmlFor="cat-desc" style={{ display: 'block', fontWeight: 500, marginBottom: '0.25rem' }}>
              Description <span style={{ fontWeight: 400, color: '#6b7280' }}>(optional)</span>
            </label>
            <textarea id="cat-desc" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500} rows={3}
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', boxSizing: 'border-box', resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
            <button type="button" onClick={onClose} disabled={saving}
              style={{ padding: '0.5rem 1.25rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>Cancel</button>
            <button type="submit" disabled={saving}
              style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: saving ? 'not-allowed' : 'pointer' }}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── UsersTab ──────────────────────────────────────────────────────────────────

function UsersTab(): React.ReactElement {
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<'closed' | 'create' | 'edit'>('closed');
  const [selected, setSelected] = useState<UserResponse | null>(null);
  const [confirmUser, setConfirmUser] = useState<UserResponse | null>(null);
  const LIMIT = 20;
  const totalPages = Math.max(1, Math.ceil(total / LIMIT));

  const loadUsers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await userService.listUsers(page, LIMIT);
      setUsers(res.users);
      setTotal(res.total);
    } catch { setError('Failed to load users.'); }
    finally { setIsLoading(false); }
  }, [page]);

  useEffect(() => { loadUsers(); }, [loadUsers]);

  async function handleToggleStatus(user: UserResponse) {
    try {
      if (user.status === 'active') await userService.deactivateUser(user.userId);
      else await userService.reactivateUser(user.userId);
      setConfirmUser(null);
      loadUsers();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Action failed.');
    }
  }

  return (
    <>
      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <button onClick={() => setModal('create')}
          style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          + Create User
        </button>
      </div>
      {isLoading ? <p aria-live="polite">Loading users…</p> : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="User list">
          <thead>
            <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
              {['Name', 'Email', 'Department', 'Role', 'Status', 'Actions'].map((h) => (
                <th key={h} scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.userId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{ padding: '0.75rem 1rem' }}>{u.name}</td>
                <td style={{ padding: '0.75rem 1rem' }}>{u.email}</td>
                <td style={{ padding: '0.75rem 1rem' }}>{u.department}</td>
                <td style={{ padding: '0.75rem 1rem' }}>{ROLE_LABELS[u.role]}</td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <span aria-label={`Status: ${u.status === 'active' ? 'Active' : 'Inactive'}`}
                    style={{ padding: '0.2rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, background: u.status === 'active' ? '#dcfce7' : '#fee2e2', color: u.status === 'active' ? '#16a34a' : '#dc2626' }}>
                    {u.status === 'active' ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <button onClick={() => { setSelected(u); setModal('edit'); }}
                    style={{ marginRight: '0.5rem', padding: '0.25rem 0.75rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer', background: '#fff' }}>Edit</button>
                  <button onClick={() => setConfirmUser(u)}
                    style={{ padding: '0.25rem 0.75rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer', background: '#fff', color: u.status === 'active' ? '#dc2626' : '#16a34a' }}>
                    {u.status === 'active' ? 'Deactivate' : 'Reactivate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
          style={{ padding: '0.4rem 0.9rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: page === 1 ? 'not-allowed' : 'pointer' }}>Previous</button>
        <span style={{ padding: '0.4rem 0.75rem' }}>Page {page} of {totalPages}</span>
        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
          style={{ padding: '0.4rem 0.9rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: page === totalPages ? 'not-allowed' : 'pointer' }}>Next</button>
      </div>
      {confirmUser && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: '#fff', borderRadius: '8px', padding: '2rem', maxWidth: '400px', width: '100%' }}>
            <h2 id="confirm-title" style={{ marginTop: 0 }}>Confirm Action</h2>
            <p>Are you sure you want to {confirmUser.status === 'active' ? 'deactivate' : 'reactivate'} <strong>{confirmUser.name}</strong>?</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setConfirmUser(null)}
                style={{ padding: '0.5rem 1.25rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button onClick={() => handleToggleStatus(confirmUser)}
                style={{ padding: '0.5rem 1.25rem', background: confirmUser.status === 'active' ? '#dc2626' : '#16a34a', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Confirm</button>
            </div>
          </div>
        </div>
      )}
      {modal === 'create' && <UserModal mode="create" onClose={() => setModal('closed')} onSaved={() => { setModal('closed'); loadUsers(); }} />}
      {modal === 'edit' && selected && (
        <UserModal mode="edit" initial={selected} onClose={() => { setModal('closed'); setSelected(null); }}
          onSaved={() => { setModal('closed'); setSelected(null); loadUsers(); }} />
      )}
    </>
  );
}

// ── CyclesTab ─────────────────────────────────────────────────────────────────

function CyclesTab(): React.ReactElement {
  const [cycles, setCycles] = useState<CycleSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [progressCycle, setProgressCycle] = useState<CycleSummary | null>(null);

  const loadCycles = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await cycleService.listCycles();
      setCycles(data);
    } catch { setError('Failed to load cycles.'); }
    finally { setIsLoading(false); }
  }, []);

  useEffect(() => { loadCycles(); }, [loadCycles]);

  async function handleAction(cycle: CycleSummary, action: 'open' | 'close' | 'archive') {
    try {
      if (action === 'open') await cycleService.openCycle(cycle.cycleId);
      else if (action === 'close') await cycleService.closeCycle(cycle.cycleId);
      else await cycleService.archiveCycle(cycle.cycleId);
      loadCycles();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Action failed.');
    }
  }

  const statusColor: Record<string, { bg: string; text: string }> = {
    scheduled: { bg: '#e0f2fe', text: '#0369a1' },
    open: { bg: '#dcfce7', text: '#16a34a' },
    closed: { bg: '#fee2e2', text: '#dc2626' },
    archived: { bg: '#f3f4f6', text: '#6b7280' },
  };

  return (
    <>
      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <button onClick={() => setShowCreate(true)}
          style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          + Create Cycle
        </button>
      </div>
      {isLoading ? <p aria-live="polite">Loading cycles…</p> : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="Evaluation cycles">
          <thead>
            <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
              {['Name', 'Status', 'Start Date', 'End Date', 'Ideas', 'Panel Members', 'Actions'].map((h) => (
                <th key={h} scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cycles.map((c) => {
              const sc = statusColor[c.status] ?? statusColor.archived;
              return (
                <tr key={c.cycleId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                  <td style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>{c.name}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <span aria-label={`Status: ${CYCLE_STATUS_LABELS[c.status]}`}
                      style={{ padding: '0.2rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, background: sc.bg, color: sc.text }}>
                      {CYCLE_STATUS_LABELS[c.status]}
                    </span>
                  </td>
                  <td style={{ padding: '0.75rem 1rem', color: '#6b7280' }}>{c.startDate}</td>
                  <td style={{ padding: '0.75rem 1rem', color: '#6b7280' }}>{c.endDate}</td>
                  <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>{c.ideaIds.length}</td>
                  <td style={{ padding: '0.75rem 1rem', textAlign: 'center' }}>{c.panelMemberIds.length}</td>
                  <td style={{ padding: '0.75rem 1rem' }}>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {c.status === 'scheduled' && (
                        <button onClick={() => handleAction(c, 'open')}
                          style={{ padding: '0.25rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer', background: '#fff', fontSize: '0.8rem' }}>Open</button>
                      )}
                      {c.status === 'open' && (
                        <button onClick={() => handleAction(c, 'close')}
                          style={{ padding: '0.25rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer', background: '#fff', fontSize: '0.8rem' }}>Close</button>
                      )}
                      {c.status === 'closed' && (
                        <button onClick={() => handleAction(c, 'archive')}
                          style={{ padding: '0.25rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer', background: '#fff', fontSize: '0.8rem' }}>Archive</button>
                      )}
                      {c.status !== 'archived' && (
                        <button onClick={() => setProgressCycle(c)}
                          style={{ padding: '0.25rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer', background: '#fff', fontSize: '0.8rem' }}>Progress</button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {showCreate && <CreateCycleModal onClose={() => setShowCreate(false)} onSaved={() => { setShowCreate(false); loadCycles(); }} />}
      {progressCycle && <CycleProgressModal cycle={progressCycle} onClose={() => setProgressCycle(null)} />}
    </>
  );
}

// ── CategoriesTab ─────────────────────────────────────────────────────────────

function CategoriesTab(): React.ReactElement {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<'closed' | 'create' | 'edit'>('closed');
  const [selected, setSelected] = useState<Category | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<Category | null>(null);

  const loadCategories = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await categoryService.listCategories();
      setCategories(data);
    } catch { setError('Failed to load categories.'); }
    finally { setIsLoading(false); }
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  async function handleDeactivate(category: Category) {
    try {
      await categoryService.deactivateCategory(category.categoryId);
      setConfirmDeactivate(null);
      loadCategories();
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? 'Action failed.');
    }
  }

  return (
    <>
      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '1rem' }}>
        <button onClick={() => setModal('create')}
          style={{ padding: '0.5rem 1.25rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          + Create Category
        </button>
      </div>
      {isLoading ? <p aria-live="polite">Loading categories…</p> : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="Category list">
          <thead>
            <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
              {['Name', 'Description', 'Status', 'Actions'].map((h) => (
                <th key={h} scope="col" style={{ padding: '0.75rem 1rem', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.categoryId} style={{ borderBottom: '1px solid #f3f4f6' }}>
                <td style={{ padding: '0.75rem 1rem', fontWeight: 500 }}>{c.name}</td>
                <td style={{ padding: '0.75rem 1rem', color: '#6b7280', fontSize: '0.875rem' }}>{c.description ?? '—'}</td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <span aria-label={`Status: ${c.active ? 'Active' : 'Inactive'}`}
                    style={{ padding: '0.2rem 0.6rem', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 600, background: c.active ? '#dcfce7' : '#f3f4f6', color: c.active ? '#16a34a' : '#6b7280' }}>
                    {c.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={{ padding: '0.75rem 1rem' }}>
                  <button onClick={() => { setSelected(c); setModal('edit'); }}
                    style={{ marginRight: '0.5rem', padding: '0.25rem 0.75rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer', background: '#fff' }}>Edit</button>
                  {c.active && (
                    <button onClick={() => setConfirmDeactivate(c)}
                      style={{ padding: '0.25rem 0.75rem', border: '1px solid #d1d5db', borderRadius: '4px', cursor: 'pointer', background: '#fff', color: '#dc2626' }}>Deactivate</button>
                  )}
                </td>
              </tr>
            ))}
            {categories.length === 0 && (
              <tr><td colSpan={4} style={{ padding: '1.5rem', textAlign: 'center', color: '#6b7280' }}>No categories yet.</td></tr>
            )}
          </tbody>
        </table>
      )}
      {confirmDeactivate && (
        <div role="alertdialog" aria-modal="true" aria-labelledby="deactivate-cat-title"
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50 }}>
          <div style={{ background: '#fff', borderRadius: '8px', padding: '2rem', maxWidth: '400px', width: '100%' }}>
            <h2 id="deactivate-cat-title" style={{ marginTop: 0 }}>Deactivate Category</h2>
            <p>Deactivate <strong>{confirmDeactivate.name}</strong>? It will no longer appear in idea submission dropdowns.</p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setConfirmDeactivate(null)}
                style={{ padding: '0.5rem 1.25rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer' }}>Cancel</button>
              <button onClick={() => handleDeactivate(confirmDeactivate)}
                style={{ padding: '0.5rem 1.25rem', background: '#dc2626', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Deactivate</button>
            </div>
          </div>
        </div>
      )}
      {modal === 'create' && <CategoryModal mode="create" onClose={() => setModal('closed')} onSaved={() => { setModal('closed'); loadCategories(); }} />}
      {modal === 'edit' && selected && (
        <CategoryModal mode="edit" initial={selected} onClose={() => { setModal('closed'); setSelected(null); }}
          onSaved={() => { setModal('closed'); setSelected(null); loadCategories(); }} />
      )}
    </>
  );
}

// ── AuditLogTab ───────────────────────────────────────────────────────────────

function AuditLogTab(): React.ReactElement {
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [lastKey, setLastKey] = useState<string | undefined>();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filters, setFilters] = useState<AuditQueryParams>({
    startDate: todayMinus(7),
    endDate: today(),
    actionType: '',
    actorId: '',
  });

  const loadEntries = useCallback(async (append = false, cursor?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      const params: AuditQueryParams = {
        startDate: filters.startDate,
        endDate: filters.endDate,
        ...(filters.actionType ? { actionType: filters.actionType } : {}),
        ...(filters.actorId ? { actorId: filters.actorId } : {}),
        limit: 50,
        ...(cursor ? { lastKey: cursor } : {}),
      };
      const result = await auditService.listAuditLog(params);
      setEntries((prev) => append ? [...prev, ...result.entries] : result.entries);
      setLastKey(result.lastKey);
    } catch { setError('Failed to load audit log.'); }
    finally { setIsLoading(false); }
  }, [filters]);

  useEffect(() => { loadEntries(); }, [loadEntries]);

  function handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    setLastKey(undefined);
    loadEntries(false);
  }

  function formatTimestamp(timestampEventId: string): string {
    const ts = timestampEventId.split('#')[0];
    if (!ts) return timestampEventId;
    return new Date(ts).toLocaleString();
  }

  return (
    <>
      {error && <div role="alert" style={{ color: '#dc2626', marginBottom: '1rem' }}>{error}</div>}
      <form onSubmit={handleApplyFilters} style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '1.5rem', alignItems: 'flex-end' }}>
        <div>
          <label htmlFor="audit-start" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.2rem' }}>Start Date</label>
          <input id="audit-start" type="date" value={filters.startDate}
            onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value }))}
            style={{ padding: '0.4rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '4px' }} />
        </div>
        <div>
          <label htmlFor="audit-end" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.2rem' }}>End Date</label>
          <input id="audit-end" type="date" value={filters.endDate}
            onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value }))}
            style={{ padding: '0.4rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '4px' }} />
        </div>
        <div>
          <label htmlFor="audit-action" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.2rem' }}>Action Type</label>
          <select id="audit-action" value={filters.actionType ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, actionType: e.target.value }))}
            style={{ padding: '0.4rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '4px' }}>
            <option value="">All</option>
            {AUDIT_ACTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="audit-actor" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 500, marginBottom: '0.2rem' }}>Actor ID</label>
          <input id="audit-actor" type="text" value={filters.actorId ?? ''} placeholder="User ID"
            onChange={(e) => setFilters((f) => ({ ...f, actorId: e.target.value }))}
            style={{ padding: '0.4rem 0.6rem', border: '1px solid #d1d5db', borderRadius: '4px', width: '180px' }} />
        </div>
        <button type="submit"
          style={{ padding: '0.4rem 1rem', background: '#2563eb', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Apply Filters
        </button>
      </form>

      {isLoading && entries.length === 0 ? (
        <p aria-live="polite">Loading audit log…</p>
      ) : (
        <>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }} aria-label="Audit log entries">
              <thead>
                <tr style={{ borderBottom: '2px solid #e5e7eb', textAlign: 'left' }}>
                  {['Timestamp', 'Actor', 'Action Type', 'Entity Type', 'Entity ID', 'Details'].map((h) => (
                    <th key={h} scope="col" style={{ padding: '0.6rem 0.75rem', fontWeight: 600, fontSize: '0.85rem', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const rowId = entry.timestampEventId;
                  const isExpanded = expandedId === rowId;
                  return (
                    <React.Fragment key={rowId}>
                      <tr style={{ borderBottom: '1px solid #f3f4f6' }}>
                        <td style={{ padding: '0.6rem 0.75rem', fontSize: '0.8rem', whiteSpace: 'nowrap', color: '#374151' }}>
                          {formatTimestamp(entry.timestampEventId)}
                        </td>
                        <td style={{ padding: '0.6rem 0.75rem', fontSize: '0.8rem', fontFamily: 'monospace', color: '#6b7280' }}>
                          {entry.actorId.slice(0, 12)}…
                        </td>
                        <td style={{ padding: '0.6rem 0.75rem', fontSize: '0.8rem' }}>
                          <span style={{ padding: '0.15rem 0.5rem', background: '#eff6ff', color: '#1d4ed8', borderRadius: '4px', fontFamily: 'monospace' }}>
                            {entry.actionType}
                          </span>
                        </td>
                        <td style={{ padding: '0.6rem 0.75rem', fontSize: '0.8rem', color: '#374151' }}>{entry.entityType}</td>
                        <td style={{ padding: '0.6rem 0.75rem', fontSize: '0.8rem', fontFamily: 'monospace', color: '#6b7280' }}>
                          {entry.entityId.slice(0, 12)}…
                        </td>
                        <td style={{ padding: '0.6rem 0.75rem' }}>
                          {entry.metadata && Object.keys(entry.metadata).length > 0 && (
                            <button
                              onClick={() => setExpandedId(isExpanded ? null : rowId)}
                              aria-expanded={isExpanded}
                              style={{ padding: '0.15rem 0.5rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: 'pointer', fontSize: '0.75rem' }}>
                              {isExpanded ? 'Hide' : 'Show'}
                            </button>
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr style={{ background: '#f9fafb' }}>
                          <td colSpan={6} style={{ padding: '0.75rem 1rem' }}>
                            <pre style={{ margin: 0, fontSize: '0.75rem', color: '#374151', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                              {JSON.stringify(entry.metadata, null, 2)}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
                {entries.length === 0 && !isLoading && (
                  <tr><td colSpan={6} style={{ padding: '1.5rem', textAlign: 'center', color: '#6b7280' }}>No audit entries found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {lastKey && (
            <div style={{ textAlign: 'center', marginTop: '1rem' }}>
              <button onClick={() => loadEntries(true, lastKey)} disabled={isLoading}
                style={{ padding: '0.5rem 1.5rem', border: '1px solid #d1d5db', borderRadius: '4px', background: '#fff', cursor: isLoading ? 'not-allowed' : 'pointer' }}>
                {isLoading ? 'Loading…' : 'Load More'}
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

// ── AdminPage ─────────────────────────────────────────────────────────────────

export default function AdminPage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');

  const tabStyle = (tab: AdminTab): React.CSSProperties => ({
    padding: '0.6rem 1.25rem',
    border: 'none',
    borderBottom: activeTab === tab ? '2px solid #2563eb' : '2px solid transparent',
    background: 'none',
    cursor: 'pointer',
    fontWeight: activeTab === tab ? 600 : 400,
    color: activeTab === tab ? '#2563eb' : '#374151',
    fontSize: '0.95rem',
  });

  return (
    <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1>Admin</h1>
      <div style={{ display: 'flex', borderBottom: '1px solid #e5e7eb', marginBottom: '1.5rem' }} role="tablist">
        <button role="tab" aria-selected={activeTab === 'users'} onClick={() => setActiveTab('users')} style={tabStyle('users')}>
          User Management
        </button>
        <button role="tab" aria-selected={activeTab === 'cycles'} onClick={() => setActiveTab('cycles')} style={tabStyle('cycles')}>
          Evaluation Cycles
        </button>
        <button role="tab" aria-selected={activeTab === 'categories'} onClick={() => setActiveTab('categories')} style={tabStyle('categories')}>
          Categories
        </button>
        <button role="tab" aria-selected={activeTab === 'audit'} onClick={() => setActiveTab('audit')} style={tabStyle('audit')}>
          Audit Log
        </button>
      </div>
      {activeTab === 'users' && <UsersTab />}
      {activeTab === 'cycles' && <CyclesTab />}
      {activeTab === 'categories' && <CategoriesTab />}
      {activeTab === 'audit' && <AuditLogTab />}
    </div>
  );
}
