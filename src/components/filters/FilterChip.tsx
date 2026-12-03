import clsx from 'clsx';
import { useFilters, useFilterDispatch, type FacetKey } from '../../context/FilterContext';

interface Props {
  facet: FacetKey;
  value: string;
  label?: string;
  dot?: string;
}

export default function FilterChip({ facet, value, label, dot }: Props) {
  const { filters } = useFilters();
  const dispatch = useFilterDispatch();
  const active = filters[facet].includes(value);

  return (
    <button
      type="button"
      className={clsx('fchip', active && 'active')}
      onClick={() => dispatch({ type: 'TOGGLE', facet, value })}
    >
      {dot && <span className="pdot" style={{ background: dot }} />}
      <span>{label ?? value}</span>
    </button>
  );
}
