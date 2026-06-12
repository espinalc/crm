import { useState, useRef } from 'react';
import { api } from '../api';
import { useAuth } from '../contexts/AuthContext';
import Avatar from './Avatar';

export default function ProfileModal({ onClose }) {
  const { user, refreshUser } = useAuth();
  const [form, setForm]     = useState({ name: user?.name || '', email: user?.email || '', password: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError]   = useState('');
  const [ok, setOk]         = useState(false);
  const fileRef = useRef(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await api.users.uploadAvatar(file);
      await api.users.updateMe({ avatar_url: url });
      await refreshUser();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setOk(false);
    try {
      const payload = {};
      if (form.name  !== user?.name)  payload.name  = form.name;
      if (form.email !== user?.email) payload.email = form.email;
      if (form.password)              payload.password = form.password;
      if (Object.keys(payload).length) await api.users.updateMe(payload);
      setOk(true);
      setForm(f => ({ ...f, password: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-800">Mi perfil</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <div className="p-5 space-y-4">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <Avatar name={user?.name} url={user?.avatar_url} size="lg" />
            <div>
              <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
              <button type="button" onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50">
                {uploading ? 'Subiendo…' : 'Cambiar foto'}
              </button>
              <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WebP — máx 2 MB</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="label">Nombre</label>
              <input value={form.name} onChange={e => set('name', e.target.value)} className="input" />
            </div>
            <div>
              <label className="label">Email</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)} className="input" />
            </div>
            <div>
              <label className="label">Nueva contraseña</label>
              <input type="password" value={form.password} onChange={e => set('password', e.target.value)}
                className="input" placeholder="Dejar vacío para no cambiar" />
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
            {ok    && <p className="text-sm text-green-600 bg-green-50 rounded-lg px-3 py-2">Guardado correctamente</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="btn-secondary">Cerrar</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
