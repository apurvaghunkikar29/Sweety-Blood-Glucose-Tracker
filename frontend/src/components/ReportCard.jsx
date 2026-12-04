import { formatRange } from '../utils/date';

export default function ReportCard({ title, description, report, loading, emptyText }) {
  const summary = report?.summary;

  return (
    <section className="report-card">
      <div className="report-card-header">
        <div>
          <h2>{title}</h2>
          <p className="report-description">{description}</p>
        </div>
        {report && <span className="report-range">{formatRange(report.range.start, report.range.end)}</span>}
      </div>

      {loading ? (
        <p className="muted">
          <span className="spinner" aria-hidden="true" /> Loading report…
        </p>
      ) : !summary || summary.count === 0 ? (
        <p className="empty-inline">{emptyText}</p>
      ) : (
        <>
          <div className="stat-grid">
            <div className="stat">
              <span className="stat-label">Highest</span>
              <strong>
                {summary.highest} <small>mg/dl</small>
              </strong>
            </div>
            <div className="stat">
              <span className="stat-label">Lowest</span>
              <strong>
                {summary.lowest} <small>mg/dl</small>
              </strong>
            </div>
            <div className="stat">
              <span className="stat-label">Average</span>
              <strong>
                {summary.average} <small>mg/dl</small>
              </strong>
            </div>
          </div>
          <p className="report-count">
            {summary.count} reading{summary.count === 1 ? '' : 's'}
          </p>
        </>
      )}
    </section>
  );
}
