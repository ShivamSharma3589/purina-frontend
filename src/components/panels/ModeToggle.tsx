export type Mode = 'volume' | 'growth';

interface Props {
  mode: Mode;
  onChange: (m: Mode) => void;
  volumeLabel?: string;
  growthLabel?: string;
}

export default function ModeToggle({
  mode,
  onChange,
  volumeLabel = 'Volume',
  growthLabel = 'Growth',
}: Props) {
  return (
    <div className="hm-toggle">
      <button
        type="button"
        className={`hm-toggle-btn ${mode === 'volume' ? 'active' : ''}`}
        onClick={() => onChange('volume')}
      >{volumeLabel}</button>
      <button
        type="button"
        className={`hm-toggle-btn ${mode === 'growth' ? 'active' : ''}`}
        onClick={() => onChange('growth')}
      >{growthLabel}</button>
    </div>
  );
}
