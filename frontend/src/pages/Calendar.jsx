import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../api';
import ActivityModal from '../components/calendar/ActivityModal';
import DatePicker from '../components/DatePicker';

const SLOT_H  = 32;
const START_H = 7;
const END_H   = 21;
const SLOTS   = (END_H - START_H) * 2;

const DAYS   = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio',
                'agosto','septiembre','octubre','noviembre','diciembre'];

export const COLOR_MAP = {
  blue:   'bg-blue-100 border-blue-400 text-blue-800',
  green:  'bg-green-100 border-green-400 text-green-800',
  amber:  'bg-amber-100 border-amber-400 text-amber-800',
  red:    'bg-red-100 border-red-400 text-red-800',
  purple: 'bg-purple-100 border-purple-400 text-purple-800',
  orange: 'bg-orange-100 border-orange-400 text-orange-800',
  pink:   'bg-pink-100 border-pink-400 text-pink-800',
  gray:   'bg-gray-100 border-gray-400 text-gray-700',
};

function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1));
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

const fmtDate = d => [
  d.getFullYear(),
  String(d.getMonth() + 1).padStart(2, '0'),
  String(d.getDate()).padStart(2, '0'),
].join('-');

function timeLabel(slot) {
  const min = START_H * 60 + slot * 30;
  return `${String(Math.floor(min / 60)).padStart(2, '0')}:${min % 60 === 0 ? '00' : '30'}`;
}

function slotOf(scheduledAt) {
  const d = new Date(scheduledAt.replace(' ', 'T'));
  return (d.getHours() - START_H) * 2 + Math.floor(d.getMinutes() / 30);
}

function spanOf(minutes) {
  return Math.max(1, Math.ceil(minutes / 30));
}

export default function Calendar() {
  const [monday, setMonday]   = useState(() => getMonday(new Date()));
  const [activities, setActivities] = useState([]);
  const [modal, setModal]     = useState(null);
  const [loading, setLoading] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const pickerRef = useRef(null);

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const today    = fmtDate(new Date());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setActivities(await api.activities.list({
        from: fmtDate(monday),
        to:   fmtDate(addDays(monday, 6)),
      }));
    } finally {
      setLoading(false);
    }
  }, [monday]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!showPicker) return;
    const handler = (e) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target)) {
        setShowPicker(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showPicker]);

  const weekLabel = (() => {
    const end = addDays(monday, 6);
    if (monday.getMonth() === end.getMonth())
      return `${monday.getDate()} – ${end.getDate()} de ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;
    return `${monday.getDate()} ${MONTHS[monday.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]} ${end.getFullYear()}`;
  })();

  return (
    <div className="flex flex-col h-full select-none">
      <div className="shrink-0 flex items-center gap-1 px-4 py-3 bg-white border-b border-gray-200">
        <button onClick={() => setMonday(d => addDays(d, -7))}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500 text-lg leading-none">‹</button>
        <button onClick={() => setMonday(d => addDays(d, 7))}
          className="p-1.5 rounded hover:bg-gray-100 text-gray-500 text-lg leading-none">›</button>
        <button onClick={() => setMonday(getMonday(new Date()))}
          className="px-2.5 py-1 text-xs border border-gray-300 rounded-lg hover:bg-gray-50 ml-1">
          Hoy
        </button>

        {/* Etiqueta de semana — clicable para abrir date picker */}
        <div className="relative ml-2" ref={pickerRef}>
          <button
            onClick={() => setShowPicker(v => !v)}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <svg className="w-3.5 h-3.5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <rect x="3" y="4" width="18" height="18" rx="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8"  y1="2" x2="8"  y2="6" />
              <line x1="3"  y1="10" x2="21" y2="10" />
            </svg>
            <span className="text-sm font-medium text-gray-700">{weekLabel}</span>
          </button>

          {showPicker && (
            <div className="absolute top-full mt-1 left-0 z-50">
              <DatePicker
                value={fmtDate(monday)}
                onChange={(dateStr) => {
                  setMonday(getMonday(new Date(dateStr + 'T00:00:00')));
                  setShowPicker(false);
                }}
              />
            </div>
          )}
        </div>

        {loading && <span className="ml-auto text-xs text-gray-400">Cargando…</span>}
      </div>

      <div className="flex-1 overflow-auto">
        <div className="sticky top-0 z-20 flex bg-white border-b border-gray-200">
          <div className="w-14 shrink-0" />
          {weekDays.map((date, i) => {
            const isToday = fmtDate(date) === today;
            return (
              <div key={i} className={`flex-1 border-l border-gray-200 py-2 text-center ${isToday ? 'bg-blue-50' : ''}`}>
                <p className="text-xs text-gray-500">{DAYS[i]}</p>
                <p className={`text-sm font-semibold ${isToday ? 'text-blue-600' : 'text-gray-800'}`}>
                  {date.getDate()}
                </p>
              </div>
            );
          })}
        </div>

        <div className="flex" style={{ height: SLOTS * SLOT_H }}>
          <div className="w-14 shrink-0 relative">
            {Array.from({ length: SLOTS }, (_, s) => (
              <div key={s} className="absolute w-full flex items-start justify-end pr-2"
                   style={{ top: s * SLOT_H, height: SLOT_H }}>
                {s % 2 === 0 && (
                  <span className="text-xs text-gray-400 -translate-y-2">{timeLabel(s)}</span>
                )}
              </div>
            ))}
          </div>

          {weekDays.map((date, di) => {
            const dateStr = fmtDate(date);
            const isToday = dateStr === today;
            const dayActs = activities.filter(a => a.scheduled_at.startsWith(dateStr));

            return (
              <div key={di}
                   className={`flex-1 relative border-l border-gray-200 ${isToday ? 'bg-blue-50/20' : ''}`}
                   style={{ height: SLOTS * SLOT_H }}>

                {Array.from({ length: SLOTS }, (_, s) => (
                  <div
                    key={s}
                    onClick={() => setModal({ date: dateStr, time: timeLabel(s) })}
                    className={`absolute w-full cursor-pointer hover:bg-blue-50/50 transition-colors
                               ${s % 2 === 0 ? 'border-b border-gray-100' : 'border-b border-gray-50'}`}
                    style={{ top: s * SLOT_H, height: SLOT_H }}
                  />
                ))}

                {dayActs.map(act => {
                  const startSlot = slotOf(act.scheduled_at);
                  const span = spanOf(act.duration_minutes);
                  if (startSlot < 0 || startSlot >= SLOTS) return null;
                  return (
                    <div
                      key={act.id}
                      onClick={e => { e.stopPropagation(); setModal({ activity: act }); }}
                      className={`absolute left-0.5 right-0.5 rounded border-l-2 px-1 pt-0.5 overflow-hidden z-10 cursor-pointer
                                  ${COLOR_MAP[act.color] ?? COLOR_MAP.blue}`}
                      style={{ top: startSlot * SLOT_H + 1, height: span * SLOT_H - 2 }}
                    >
                      <p className="text-xs font-medium leading-tight truncate">{act.title || act.type}</p>
                      {act.person_name && span > 1 && (
                        <p className="text-xs leading-tight truncate opacity-70">{act.person_name}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {modal && <ActivityModal data={modal} onSave={() => { setModal(null); load(); }} onClose={() => setModal(null)} />}
    </div>
  );
}
