import type { Side } from '../types/stats';

interface SideToggleProps {
  side: Side;
  onChange: (side: Side) => void;
}

export function SideToggle({ side, onChange }: SideToggleProps) {
  return (
    <div className="side-toggle" role="group" aria-label="Сторона">
      {(['CT', 'T'] as const).map((value) => (
        <button
          key={value}
          type="button"
          className={`side-toggle__btn side-toggle__btn--${value}${
            side === value ? ' is-active' : ''
          }`}
          aria-pressed={side === value}
          onClick={() => onChange(value)}
        >
          {value === 'CT' ? 'CT' : 'T'}
        </button>
      ))}
    </div>
  );
}
