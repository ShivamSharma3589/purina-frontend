import { useState, type ReactNode } from 'react';
import clsx from 'clsx';

interface Props {
  label: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export default function FilterGroup({ label, defaultOpen = true, children }: Props) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className={clsx('filter-group', open && 'open')}>
      <div className="fg-label" onClick={() => setOpen((v) => !v)}>
        <span>{label}</span>
        <span className="fg-chevron">▾</span>
      </div>
      <div className="fg-body">{children}</div>
    </div>
  );
}
