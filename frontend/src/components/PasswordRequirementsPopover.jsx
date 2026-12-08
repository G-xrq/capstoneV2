import './PasswordRequirementsPopover.css';

const REQUIREMENT_LABELS = {
  length: '8+ characters',
  uppercase: 'Uppercase (A–Z)',
  lowercase: 'Lowercase (a–z)',
  number: 'Number (0–9)',
  symbol: 'Special symbol (@$!%*?)'
};

export default function PasswordRequirementsPopover({
  id,
  requirements = [],
  metCount = 0
}) {
  const total = requirements.length || 5;
  const allMet = metCount >= total;

  return (
    <div
      id={id}
      className={`pwd-req-popover${allMet ? ' is-all-met' : ''}`}
      data-accent-static="true"
      onMouseDown={(e) => e.preventDefault()}
      role="status"
      aria-live="polite"
    >
      <div className="pwd-req-pop-head">
        <span className="pwd-req-pop-title">Password requirements</span>
        <span className={`pwd-req-pop-counter${allMet ? ' is-complete' : ''}`}>
          {metCount}/{total}
        </span>
      </div>

      <ul className="pwd-req-pop-grid">
        {requirements.map((req) => (
          <li
            key={req.id}
            className={`pwd-req-pop-item${req.met ? ' is-met' : ''}${req.id === 'symbol' ? ' is-wide' : ''}`}
          >
            <span className="material-symbols-outlined pwd-req-pop-ico" aria-hidden="true">
              {req.met ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span className="pwd-req-pop-label">
              {REQUIREMENT_LABELS[req.id] || req.full || req.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
