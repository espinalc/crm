import { useState, useEffect, useRef } from 'react';
import { api } from '../../api';
import { useAuth } from '../../contexts/AuthContext';
import DatePicker from '../DatePicker';

const TYPES = [
  { value: 'visit', label: 'Visita' },
  { value: 'call',  label: 'Llamada' },
  { value: 'task',  label: 'Tarea' },
  { value: 'comida', label: 'Comida' },
  { value: 'other', label: 'Otro' },
];

const STATUSES = [
  { value: 'scheduled',  label: 'Programado' },
  { value: 'completed',  label: 'Completado' },
  { value: 'cancelled',  label: 'Cancelado' },
];

const DURATIONS = [30, 60, 90, 120];

export const COLORS = [
  { id: 'blue',   dot: 'bg-blue-500',   label: 'Azul' },
  { id: 'green',  dot: 'bg-green-500',  label: 'Verde' },
  { id: 'amber',  dot: 'bg-amber-500',  label: 'Amarillo' },
  { id: 'red',    dot: 'bg-red-500',    label: 'Rojo' },
  { id: 'purple', dot: 'bg-purple-500', label: 'Morado' },
  { id: 'orange', dot: 'bg-orange-500', label: 'Naranja' },
  { id: 'pink',   dot: 'bg-pink-500',   label: 'Rosa' },
  { id: 'gray',   dot: 'bg-gray-400',   label: 'Gris' },
];

export default function ActivityModal({ data, onSave, onClose }) {
  const { user }   = useAuth();
  const isEdit     = !!data.activity;
  const act        = data.activity ?? {};

  const [persons, setPersons] = useState([]);
  const [orgs, setOrgs]       = useState([]);
  const [saving, setSaving]   = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError]     = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const datePickerRef = useRef(null);

  useEffect(() => {
    if (!showDatePicker) return;
    const handler = (e) => {
      if (datePickerRef.current && !datePickerRef.current.contains(e.target)) {
        setShowDatePicker(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showDatePicker]);

  const [form, setForm] = useState({
    type:             isEdit ? act.type              : 'visit',
    title:            isEdit ? (act.title ?? '')     : '',
    description:      isEdit ? (act.description ?? '') : '',
    date:             isEdit ? act.scheduled_at.replace(' ', 'T').slice(0, 10) : data.date,
    time:             isEdit ? act.scheduled_at.replace(' ', 'T').slice(11, 16) : data.time,
    duration_minutes: isEdit ? act.duration_minutes  : 30,
    status:           isEdit ? act.status            : 'scheduled',
    person_id:        isEdit ? (act.person_id ?? '')       : '',
    organization_id:  isEdit ? (act.organization_id ?? '') : '',
    color:            isEdit ? (act.color ?? 'blue')       : 'blue',
  });

  useEffect(() => {
    Promise.all([api.persons.list(), api.organizations.list()])
      .then(([p, o]) => { setPersons(p); setOrgs(o); });
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handlePersonChange = (personId) => {
    setForm(f => {
      const person = persons.find(p => String(p.id) === personId);
      return {
        ...f,
        person_id:       personId,
        organization_id: personId && person?.organization_id
          ? String(person.organization_id)
          : f.organization_id,
      };
    });
  };

  const handleOrgChange = (orgId) => {
    setForm(f => {
      const currentPerson = persons.find(p => String(p.id) === f.person_id);
      const personBelongs = !currentPerson ||
        !orgId ||
        String(currentPerson.organization_id) === orgId;
      return {
        ...f,
        organization_id: orgId,
        person_id: personBelongs ? f.person_id : '',
      };
    });
  };

  const filteredPersons = form.organization_id
    ? persons.filter(p => String(p.organization_id) === form.organization_id)
    : persons;

  const filteredOrgs = form.person_id
    ? (() => {
        const person = persons.find(p => String(p.id) === form.person_id);
        return person?.organization_id
          ? orgs.filter(o => o.id === person.organization_id)
          : orgs;
      })()
    : orgs;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        type:             form.type,
        title:            form.title || null,
        description:      form.description || null,
        scheduled_at:     `${form.date}T${form.time}:00`,
        duration_minutes: Number(form.duration_minutes),
        status:           form.status,
        person_id:        form.person_id       ? Number(form.person_id)       : null,
        organization_id:  form.organization_id ? Number(form.organization_id) : null,
        color:            form.color,
      };
      isEdit
        ? await api.activities.update(act.id, payload)
        : await api.activities.create(payload);
      onSave();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('¿Eliminar esta actividad?')) return;
    setDeleting(true);
    try {
      await api.activities.delete(act.id);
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
            {isEdit ? 'Editar actividad' : 'Nueva actividad'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3">
          {/* Color picker */}
          <div>
            <label className="label">Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(c => (
                <button
                  key={c.id}
                  type="button"
                  title={c.label}
                  onClick={() => set('color', c.id)}
                  className={`w-7 h-7 rounded-full ${c.dot} flex items-center justify-center
                             transition-transform hover:scale-110
                             ${form.color === c.id ? 'ring-2 ring-offset-2 ring-gray-500 scale-110' : ''}`}
                >
                  {form.color === c.id && (
                    <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Tipo</label>
              <select value={form.type} onChange={e => set('type', e.target.value)} className="input">
                {TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Estado</label>
              <select value={form.status} onChange={e => set('status', e.target.value)} className="input">
                {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="label">Título</label>
            <input value={form.title} onChange={e => set('title', e.target.value)} className="input" placeholder="Opcional" />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2 relative" ref={datePickerRef}>
              <label className="label">Fecha</label>
              <button
                type="button"
                onClick={() => setShowDatePicker(v => !v)}
                className="input text-left flex items-center gap-2 text-gray-700"
              >
                <svg className="w-4 h-4 text-gray-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                <span className={form.date ? 'text-gray-800' : 'text-gray-400'}>
                  {form.date
                    ? new Date(form.date + 'T00:00:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
                    : 'Seleccionar fecha'}
                </span>
              </button>
              {showDatePicker && (
                <div className="absolute top-full mt-1 left-0 z-[60]">
                  <DatePicker
                    value={form.date}
                    onChange={(d) => { set('date', d); setShowDatePicker(false); }}
                  />
                </div>
              )}
            </div>
            <div>
              <label className="label">Hora</label>
              <input type="time" required step="1800" value={form.time} onChange={e => set('time', e.target.value)} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Duración</label>
            <select value={form.duration_minutes} onChange={e => set('duration_minutes', e.target.value)} className="input">
              {DURATIONS.map(d => <option key={d} value={d}>{d} min</option>)}
            </select>
          </div>

          <div>
            <label className="label">Persona</label>
            <select value={form.person_id} onChange={e => handlePersonChange(e.target.value)} className="input">
              <option value="">Sin contacto</option>
              {filteredPersons.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Organización</label>
            <select value={form.organization_id} onChange={e => handleOrgChange(e.target.value)} className="input">
              <option value="">Sin organización</option>
              {filteredOrgs.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>

          <div>
            <label className="label">Notas</label>
            <textarea rows={2} value={form.description} onChange={e => set('description', e.target.value)}
              className="input resize-none" placeholder="Opcional" />
          </div>

          {isEdit && user?.is_admin && act.owner_name && (
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg">
              <span className="text-xs text-gray-400">Propietario</span>
              <span className="text-xs font-medium text-gray-700">{act.owner_name}</span>
            </div>
          )}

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
