import { useState, type KeyboardEvent } from 'react';
import { useFilterDispatch } from '../../context/FilterContext';

export default function TagSearch() {
  const dispatch = useFilterDispatch();
  const [v, setV] = useState('');

  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return;
    const value = v.trim();
    if (!value) return;
    dispatch({ type: 'TOGGLE', facet: 'tags', value });
    setV('');
  }

  return (
    <div className="tag-search-wrap">
      <input
        type="text"
        className="tag-search-input"
        placeholder="Add tag…"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={onKey}
      />
    </div>
  );
}
