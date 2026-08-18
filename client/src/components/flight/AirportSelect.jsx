import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { api } from '../../services/api.js';

/** Accessible airport autocomplete backed by /api/airports?q= */
export default function AirportSelect({ id, label, value, onChange, placeholder = 'City or airport' }) {
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const boxRef = useRef(null);
  const debounceRef = useRef(null);

  useEffect(() => {
    const onClickOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  // Hydrate label when a value (IATA code) is set externally
  useEffect(() => {
    if (value && (!selected || selected.iata !== value)) {
      api
        .get('/airports', { params: { q: value, limit: 5 } })
        .then(({ data }) => {
          const match = data.data.find((a) => a.iata === value);
          if (match) {
            setSelected(match);
            setQuery(`${match.city} (${match.iata})`);
          }
        })
        .catch(() => {});
    }
    if (!value) {
      setSelected(null);
      setQuery('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  const search = (text) => {
    setQuery(text);
    setSelected(null);
    onChange('');
    clearTimeout(debounceRef.current);
    if (text.length < 2) {
      setOptions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get('/airports', { params: { q: text, limit: 8 } });
        setOptions(data.data);
        setOpen(true);
      } catch {
        setOptions([]);
      }
    }, 250);
  };

  const pick = (airport) => {
    setSelected(airport);
    setQuery(`${airport.city} (${airport.iata})`);
    onChange(airport.iata);
    setOpen(false);
  };

  return (
    <div className="relative" ref={boxRef}>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          id={id}
          type="text"
          className="input pl-9"
          value={query}
          placeholder={placeholder}
          onChange={(e) => search(e.target.value)}
          onFocus={() => options.length > 0 && setOpen(true)}
          autoComplete="off"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
        />
      </div>
      {open && options.length > 0 && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          className="absolute z-30 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lift"
        >
          {options.map((a) => (
            <li key={a._id} role="option" aria-selected={selected?._id === a._id}>
              <button
                type="button"
                onClick={() => pick(a)}
                className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left hover:bg-brand-50"
              >
                <span className="flex h-8 w-11 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-600">
                  {a.iata}
                </span>
                <span>
                  <span className="block text-sm font-medium text-slate-800">
                    {a.city}, {a.country}
                  </span>
                  <span className="block text-xs text-slate-500">{a.name}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
