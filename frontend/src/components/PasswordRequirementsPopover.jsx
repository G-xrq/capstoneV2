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
  const tier =
    metCount === 0
      ? 'idle'
      : metCount <= 2
        ? 'weak'
        : metCount < total
          ? 'fair'
          : 'strong';

  return (
    <div
      id={id}
      className={`pwd-req-popover tier-${tier}${allMet ? ' is-all-met' : ''}`}
      data-accent-static="true"
      onMouseDown={(e) => e.preventDefault()}
      role="status"
      aria-live="polite"
    >
      <div className="pwd-req-pop-head">
        <span className="pwd-req-pop-title">
          <span className="material-symbols-outlined pwd-req-pop-shield">
            {allMet ? 'verified_user' : 'shield'}
          </span>
          <span>Password requirements</span>
        </span>
        <span className={`pwd-req-pop-counter${allMet ? ' is-complete' : ''}`}>
          {allMet ? `${metCount}/${total} Ready` : `${metCount}/${total} met`}
        </span>
      </div>

      <div className="pwd-req-pop-segments" aria-hidden="true">
        {Array.from({ length: total }).map((_, idx) => (
          <span
            key={idx}
            className={`pwd-req-pop-seg${idx < metCount ? ` is-lit tier-${tier}` : ''}`}
          />
        ))}
      </div>

      <ul className="pwd-req-pop-grid">
        {requirements.map((req) => (
          <li
            key={req.id}
            className={`pwd-req-pop-item${req.met ? ' is-met' : ''}${req.id === 'symbol' ? ' is-wide' : ''}`}
          >
            <span className="pwd-req-pop-check" aria-hidden="true">
              {req.met && (
                <span className="material-symbols-outlined">check</span>
              )}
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
