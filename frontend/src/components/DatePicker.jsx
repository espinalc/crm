import { useState } from 'react';

const MONTHS = [
  'Enero','Febrero','Marzo','Abril','Mayo','Junio',
  'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
];
const DOW = ['Lu','Ma','Mi','Ju','Vi','Sá','Do'];

function buildCells(year, month) {
  const firstDow = new Date(year, month, 1).getDay(); // 0=Dom
  const offset   = firstDow === 0 ? 6 : firstDow - 1; // Lun=0
  const total    = new Date(year, month + 1, 0).getDate();
  const cells    = Array(offset).fill(null);
  for (let d = 1; d <= total; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export default function DatePicker({ value, onChange }) {
  const init = value ? new Date(value + 'T00:00:00') : new Date();
  const [view, setView] = useState({ year: init.getFullYear(), month: init.getMonth() });

  const cells = buildCells(view.year, view.month);
  const today = new Date();
  const sel   = value ? new Date(value + 'T00:00:00') : null;

  const prev = () => setView(v =>
    v.month === 0 ? { year: v.year - 1, month: 11 } : { ...v, month: v.month - 1 });
  const next = () => setView(v =>
    v.month === 11 ? { year: v.year + 1, month: 0 } : { ...v, month: v.month + 1 });

  const pick = (day) => {
    if (!day) return;
    onChange([
      view.year,
      String(view.month + 1).padStart(2, '0'),
      String(day).padStart(2, '0'),
    ].join('-'));
  };

  const isSelected = (day) =>
    sel && day &&
    sel.getFullYear() === view.year &&
    sel.getMonth()    === view.month &&
    sel.getDate()     === day;

  const isToday = (day) =>
    day &&
    today.getFullYear() === view.year &&
    today.getMonth()    === view.month &&
    today.getDate()     === day;

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-xl p-3 w-64 select-none">
      <div className="flex items-center justify-between mb-2">
        <button type="button" onClick={prev}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 text-lg font-light">
          ‹
        </button>
        <span className="text-sm font-semibold text-gray-700">
          {MONTHS[view.month]} {view.year}
        </span>
        <button type="button" onClick={next}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-gray-100 text-gray-500 text-lg font-light">
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 mb-1">
        {DOW.map(d => (
          <div key={d} className="text-center text-xs font-medium text-gray-400 py-1">{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {cells.map((day, i) => (
          <button
            key={i}
            type="button"
            onClick={() => pick(day)}
            disabled={!day}
            className={[
              'h-8 text-xs rounded-lg transition-colors',
              !day            ? 'invisible'                              : '',
              isSelected(day) ? 'bg-blue-600 text-white font-semibold hover:bg-blue-700' : '',
              isToday(day) && !isSelected(day) ? 'text-blue-600 font-semibold hover:bg-blue-50' : '',
              !isSelected(day) && !isToday(day) && day ? 'text-gray-700 hover:bg-gray-100' : '',
            ].join(' ')}
          >
            {day ?? ''}
          </button>
        ))}
      </div>
    </div>
  );
}
