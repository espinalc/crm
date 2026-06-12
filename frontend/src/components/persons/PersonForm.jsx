import { useState, useEffect, useRef } from 'react';
import { api } from '../../api';
import Avatar from '../Avatar';
import ActivityModal from '../calendar/ActivityModal';

const STATUS_STYLE = {
  scheduled: 'bg-blue-100 text-blue-700',
  completed:  'bg-green-100 text-green-700',
  cancelled:  'bg-gray-100 text-gray-500',
};
const STATUS_LABEL = { scheduled: 'Programado', completed: 'Completado', cancelled: 'Cancelado' };

function fmtDateTime(str) {
  if (!str) return '—';
  const d = new Date(str.replace(' ', 'T'));
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })
    + ' ' + d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

export default function PersonForm({ person, onSave, onClose }) {
  const isEdit = !!person;

  const [orgs, setOrgs]             = useState([]);
  const [activities, setActivities] = useState([]);
  const [saving, setSaving]         = useState(false);
  const [deleting, setDeleting]     = useState(false);
  const [uploading, setUploading]   = useState(false);
  const [error, setError]           = useState('');
  const [actModal, setActModal]     = useState(null);
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    name:            isEdit ? person.name                    : '',
    organization_id: isEdit ? (person.organization_id ?? '') : '',
    email:           isEdit ? (person.email ?? '')            : '',
    phone:           isEdit ? (person.phone ?? '')            : '',
    avatar_url:      isEdit ? (person.avatar_url ?? '')       : '',
  });

  useEffect(() => {
    api.organizations.list().then(setOrgs);
  }, []);

  const loadActivities = () => {
    if (isEdit) {
      api.activities.list({ person_id: person.id }).then(setActivities);
    }
  };

  useEffect(() => { loadActivities(); }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleAvatar = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { url } = await api.persons.uploadAvatar(file);
      set('avatar_url', url);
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
    try {
      const payload = {
        name:            form.name,
        organization_id: form.organization_id ? Number(form.organization_id) : null,
        email:           form.email || null,
        phone:           form.phone || null,
        avatar_url:      form.avatar_url || null,
      };
      isEdit
        ? await api.persons.update(person.id, payload)
        : await api.persons.create(payload);
      onSave();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`¿Eliminar a ${person.name}?`)) return;
    setDeleting(true);
    try {
      await api.persons.delete(person.id);
      onSave();
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className={`bg-white rounded-2xl shadow-xl w-full flex flex-col
                        ${isEdit ? 'max-w-2xl max-h-[90vh]' : 'max-w-md'}`} onClick={e => e.stopPropagation()}>

          {/* Cabecera */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 shrink-0">
            <h2 className="text-base font-semibold text-gray-800">
              {isEdit ? `Editar — ${person.name}` : 'Nueva persona'}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
          </div>

          {/* Cuerpo: dos columnas cuando es edición */}
          <div className={`flex overflow-hidden flex-1 min-h-0 ${isEdit ? 'divide-x divide-gray-200' : ''}`}>

            {/* Columna izquierda: campos del formulario */}
            <form onSubmit={handleSubmit} className="p-5 space-y-4 flex flex-col overflow-y-auto
                                                     w-full shrink-0 md:w-80">
              {/* Avatar */}
              <div className="flex items-center gap-3">
                <Avatar name={form.name || '?'} url={form.avatar_url} size="lg" />
                <div>
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
                  <button type="button" onClick={() => fileRef.current?.click()}
                    disabled={uploading}
                    className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50">
                    {uploading ? 'Subiendo…' : 'Subir foto'}
                  </button>
                  <p className="text-xs text-gray-400 mt-0.5">JPG, PNG, WebP — máx 2 MB</p>
                </div>
              </div>

              <div>
                <label className="label">Nombre *</label>
                <input required value={form.name} onChange={e => set('name', e.target.value)} className="input" autoFocus />
              </div>
              <div>
                <label className="label">Organización</label>
                <select value={form.organization_id} onChange={e => set('organization_id', e.target.value)} className="input">
                  <option value="">Sin organización</option>
                  {orgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Email</label>
                <input type="email" value={form.email} onChange={e => set('email', e.target.value)} className="input" />
              </div>
              <div>
                <label className="label">Teléfono</label>
                <input value={form.phone} onChange={e => set('phone', e.target.value)} className="input" />
              </div>

              {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

              <div className="flex items-center justify-between pt-1 mt-auto">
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

            {/* Columna derecha: actividades (solo en edición) */}
            {isEdit && (
              <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 shrink-0">
                  <h3 className="text-sm font-semibold text-gray-700">Actividades</h3>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {activities.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center mt-8 px-4">
                      No hay actividades registradas para esta persona.
                    </p>
                  ) : (
                    <ul className="divide-y divide-gray-100">
                      {activities.map(act => (
                        <li
                          key={act.id}
                          onClick={() => setActModal({ activity: act })}
                          className="px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-sm font-medium text-gray-800 truncate">
                              {act.title || act.type}
                            </p>
                            <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium
                                            ${STATUS_STYLE[act.status] ?? STATUS_STYLE.scheduled}`}>
                              {STATUS_LABEL[act.status] ?? act.status}
                            </span>
                          </div>
                          {act.organization_name && (
                            <p className="text-xs text-gray-400 mt-0.5 truncate">{act.organization_name}</p>
                          )}
                          <p className="text-xs text-gray-400 mt-0.5">{fmtDateTime(act.scheduled_at)}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {actModal && (
        <ActivityModal
          data={actModal}
          onSave={() => { setActModal(null); loadActivities(); }}
          onClose={() => setActModal(null)}
        />
      )}
    </>
  );
}
