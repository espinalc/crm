import { useState, useEffect } from 'react';
import { api } from '../api';
import { useAuth } from '../contexts/AuthContext';
import OrgForm from '../components/organizations/OrgForm';

function fmtActivity(o) {
  if (!o.next_activity_at) return '—';
  const d = new Date(o.next_activity_at.replace(' ', 'T'));
  return `${d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })} · ${o.next_activity_type}`;
}

export default function Organizations() {
  const { user }            = useAuth();
  const [orgs, setOrgs]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal]   = useState(null);
  const isAdmin = user?.is_admin;

  const load = async () => {
    setLoading(true);
    try { setOrgs(await api.organizations.list()); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleSave = () => { setModal(null); load(); };

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-xl font-semibold text-gray-800">Organizaciones</h1>
        <button onClick={() => setModal({})} className="btn-primary">+ Nueva organización</button>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Cargando…</p>
      ) : orgs.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-gray-400 text-sm">No hay organizaciones todavía.</p>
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
                <th className="px-4 py-3 font-medium text-gray-600">Dirección</th>
                <th className="px-4 py-3 font-medium text-gray-600">Personas</th>
                <th className="px-4 py-3 font-medium text-gray-600">Próxima actividad</th>
                {isAdmin && <th className="px-4 py-3 font-medium text-gray-600">Propietario</th>}
              </tr>
            </thead>
            <tbody>
              {orgs.map(o => (
                <tr key={o.id} onClick={() => setModal(o)}
                    className="border-b border-gray-100 last:border-0 hover:bg-gray-50 cursor-pointer transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-800">{o.name}</td>
                  <td className="px-4 py-3 text-gray-500">{o.address || '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{o.persons_count}</td>
                  <td className="px-4 py-3 text-gray-500">{fmtActivity(o)}</td>
                  {isAdmin && (
                    <td className="px-4 py-3">
                      <span className="text-xs text-gray-500">{o.owner_name || '—'}</span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal !== null && (
        <OrgForm org={modal.id ? modal : null} onSave={handleSave} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
