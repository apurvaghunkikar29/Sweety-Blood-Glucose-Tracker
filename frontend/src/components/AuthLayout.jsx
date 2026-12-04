export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="auth-page">
      <section className="auth-panel">
        <div>
          <span className="auth-brand-mark" aria-hidden="true">
            S
          </span>
          <h1>Sweety</h1>
          <p className="auth-tagline">A calm, simple place to record your blood glucose readings.</p>
        </div>

        <ul className="auth-features">
          <li>Record up to four readings every day.</li>
          <li>See your daily, month-to-date and previous-month reports.</li>
          <li>Your readings stay private to your account.</li>
        </ul>

        <p className="auth-panel-note">Built for everyday diabetes tracking.</p>
      </section>

      <section className="auth-card-wrap">
        <div className="auth-card">
          <h2>{title}</h2>
          <p className="auth-subtitle">{subtitle}</p>
          {children}
          <div className="auth-footer">{footer}</div>
        </div>
      </section>
    </div>
  );
}
