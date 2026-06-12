import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../api';
import Avatar from '../components/Avatar';
import ActivityModal from '../components/calendar/ActivityModal';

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

function UserModal({ user, onSave, onClose }) {
  const isEdit = !!user;

  const [form, setForm]         = useState({
    name:     isEdit ? user.name  : '',
    email:    isEdit ? user.email : '',
    password: '',
    is_admin: isEdit ? !!user.is_admin : false,
  });
  const [activities, setActivities] = useState([]);
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState('');
  const [actModal, setActModal] = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const loadActivities = () => {
    if (isEdit) {
      api.activities.list({ owner_id: user.id }).then(setActivities).catch(() => {});
    }
  };

  useEffect(() => { loadActivities(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        const payload = { is_admin: form.is_admin };
        if (form.name     !== user.name)  payload.name     = form.name;
        if (form.email    !== user.email) payload.email    = form.email;
        if (form.password)                payload.password = form.password;
        await api.users.update(user.id, payload);
      } else {
        await api.users.create({
          name: form.name, email: form.email,
          password: form.password, is_admin: form.is_admin,
        });
      }
      onSave();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
        <div className={`bg-white rounded-2xl shadow-xl w-full flex flex-col
                        ${isEdit ? 'max-w-2xl max-h-[90vh]' : 'max-w-sm'}`} onClick={e => e.stopPropagation()}>

          {/* Cabecera */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 shrink-0">
            <h2 className="text-base font-semibold text-gray-800">
              {isEdit ? `Editar — ${user.name}` : 'Nuevo usuario'}
            </h2>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
          </div>

          {/* Cuerpo */}
          <div className={`flex overflow-hidden flex-1 min-h-0 ${isEdit ? 'divide-x divide-gray-200' : ''}`}>

            {/* Columna izquierda: formulario */}
            <form onSubmit={handleSubmit}
              className="p-5 space-y-4 flex flex-col overflow-y-auto w-full shrink-0 md:w-72">

              <div>
                <label className="label">Nombre *</label>
                <input required value={form.name} onChange={e => set('name', e.target.value)}
                  className="input" autoFocus />
              </div>
              <div>
                <label className="label">Email *</label>
                <input required type="email" value={form.email}
                  onChange={e => set('email', e.target.value)} className="input" />
              </div>
              <div>
                <label className="label">
                  {isEdit ? 'Nueva contraseña' : 'Contraseña *'}
                </label>
                <input
                  required={!isEdit}
                  type="password"
                  value={form.password}
                  onChange={e => set('password', e.target.value)}
                  className="input"
                  placeholder={isEdit ? 'Dejar vacío para no cambiar' : 'Mínimo 6 caracteres'}
                  minLength={6}
                />
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.is_admin}
                  onChange={e => set('is_admin', e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-blue-600" />
                <span className="text-sm text-gray-700">Administrador</span>
              </label>

              {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

              <div className="flex justify-end gap-2 pt-1 mt-auto">
                <button type="button" onClick={onClose} className="btn-secondary">Cancelar</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? 'Guardando…' : 'Guardar'}
                </button>
              </div>
            </form>

            {/* Columna derecha: actividades del usuario (solo edición) */}
            {isEdit && (
              <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-100 shrink-0">
                  <h3 className="text-sm font-semibold text-gray-700">Actividades</h3>
                  <p className="text-xs text-gray-400">{activities.length} en total</p>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {activities.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center mt-8 px-4">
                      Este usuario no tiene actividades registradas.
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
                          {act.person_name && (
                            <p className="text-xs text-gray-400 truncate">{act.person_name}</p>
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

export default function Users() {
  const { user: me }          = useAuth();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(null);
  const [error, setError]     = useState('');

  const load = async () => {
    setLoading(true);
    try { setUsers(await api.users.list()); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (u) => {
    if (!confirm(`¿Eliminar al usuario "${u.name}"? Esta acción no se puede deshacer.`)) return;
    try { await api.users.delete(u.id); load(); }
    catch (e) { alert(e.message); }
  };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl font-semibold text-gray-800">Usuarios</h1>
          <p className="text-xs text-gray-400 mt-0.5">Solo visibles para administradores</p>
        </div>
        <button onClick={() => setModal({})} className="btn-primary">+ Nuevo usuario</button>
      </div>

      {error && <p className="text-sm text-red-600 mb-4">{error}</p>}

      {loading ? (
        <p className="text-sm text-gray-500">Cargando…</p>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left">
                <th className="px-4 py-3 font-medium text-gray-600">Usuario</th>
                <th className="px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="px-4 py-3 font-medium text-gray-600">Rol</th>
                <th className="px-4 py-3 font-medium text-gray-600">Alta</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={u.name} url={u.avatar_url} size="sm" />
                      <span className="font-medium text-gray-800">
                        {u.name}
                        {u.id === me?.id && <span className="ml-1.5 text-xs text-gray-400">(tú)</span>}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium
                      ${u.is_admin ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'}`}>
                      {u.is_admin ? 'Admin' : 'Usuario'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-400 text-xs">
                    {new Date(u.created_at).toLocaleDateString('es-ES')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => setModal(u)}
                        className="text-xs text-blue-600 hover:text-blue-800">
                        Editar
                      </button>
                      {u.id !== me?.id && (
                        <button onClick={() => handleDelete(u)}
                          className="text-xs text-red-500 hover:text-red-700">
                          Eliminar
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal !== null && (
        <UserModal
          user={modal.id ? modal : null}
          onSave={() => { setModal(null); load(); }}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
