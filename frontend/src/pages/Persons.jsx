import { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../contexts/AuthContext';
import PersonForm from '../components/persons/PersonForm';
import Avatar from '../components/Avatar';

function fmtActivity(p) {
  if (!p.next_activity_at) return '—';
  const d = new Date(p.next_activity_at.replace(' ', 'T'));
  return `${d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })} · ${p.next_activity_type}`;
}

export default function Persons() {
  const { user }              = useAuth();
  const [persons, setPersons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]     = useState(null);
  const isAdmin = user?.is_admin;

  const load = async () => {
    setLoading(true);
    try { setPersons(await api.persons.list()); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSave = () => { setModal(null); load(); };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-gray-800">Personas</h1>
        <button onClick={() => setModal({})} className="btn-primary">+ Nueva persona</button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Cargando…</p>
      ) : persons.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-gray-400 text-sm">No hay personas todavía.</p>
          <button onClick={() => setModal({})} className="mt-3 text-sm text-blue-600 hover:underline">
            Crear la primera
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50 text-left">
                <th className="px-4 py-3 font-medium text-gray-600">Nombre</th>
                <th className="px-4 py-3 font-medium text-gray-600">Organización</th>
                <th className="px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="px-4 py-3 font-medium text-gray-600">Teléfono</th>
                <th className="px-4 py-3 font-medium text-gray-600">Próxima actividad</th>
                {isAdmin && <th className="px-4 py-3 font-medium text-gray-600">Propietario</th>}
              </tr>
            </thead>
            <tbody>
              {persons.map(p => (
                <tr key={p.id} onClick={() => setModal(p)}
                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50 cursor-pointer transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={p.name} url={p.avatar_url} size="sm" />
                      <span className="font-medium text-gray-800">{p.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-500">{p.organization_name || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{p.email || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{p.phone || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{fmtActivity(p)}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-500">{p.owner_name || '—'}</span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal !== null && (
        <PersonForm person={modal.id ? modal : null} onSave={handleSave} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
