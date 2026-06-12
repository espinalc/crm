import { useState } from 'react';
import { api } from '../../api';

export default function OrgForm({ org, onSave, onClose }) {
  const isEdit = !!org;
  const [saving, setSaving]   = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError]     = useState('');

  const [form, setForm] = useState({
    name:    isEdit ? org.name           : '',
    address: isEdit ? (org.address ?? '') : '',
  });

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { name: form.name, address: form.address || null };
      isEdit
        ? await api.organizations.update(org.id, payload)
        : await api.organizations.create(payload);
      onSave();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`¿Eliminar "${org.name}"? Las personas vinculadas perderán la referencia.`)) return;
    setDeleting(true);
    try {
      await api.organizations.delete(org.id);
      onSave();
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-800">
            {isEdit ? `Editar — ${org.name}` : 'Nueva organización'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="label">Nombre *</label>
            <input required value={form.name} onChange={e => set('name', e.target.value)} className="input" autoFocus />
          </div>
          <div>
            <label className="label">Dirección</label>
            <input value={form.address} onChange={e => set('address', e.target.value)} className="input" />
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          <div className="flex items-center justify-between pt-1">
            {isEdit
              ? <button type="button" onClick={handleDelete} disabled={deleting}
                  className="text-sm text-red-500 hover:text-red-700 disabled:opacity-50">
                  {deleting ? 'Eliminando…' : 'Eliminar'}
                </button>
              : <span />
            }
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Guardando…' : 'Guardar'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
