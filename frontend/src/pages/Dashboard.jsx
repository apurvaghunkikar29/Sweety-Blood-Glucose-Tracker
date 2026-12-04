import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { api } from '../api';
import ReportCard from '../components/ReportCard';
import StatusMessage from '../components/StatusMessage';
import { slotLabel } from '../constants';
import { formatDate, todayLocalDate } from '../utils/date';

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [selectedDate, setSelectedDate] = useState(todayLocalDate());
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState(location.state?.message || '');

  useEffect(() => {
    if (location.state?.message) {
      setNotice(location.state.message);
    }
  }, [location.state]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    Promise.all([
      api.get(`/reports/daily?date=${selectedDate}`),
      api.get(`/reports/month-to-date?date=${selectedDate}`),
      api.get(`/reports/monthly?date=${selectedDate}`),
    ])
      .then(([daily, monthToDate, monthly]) => {
        if (active) {
          setReports({ daily, monthToDate, monthly });
        }
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [selectedDate, reloadKey]);

  const firstName = user.name.split(' ')[0];

  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">Your health dashboard</p>
          <h1>Hello, {firstName}.</h1>
          <p className="muted">
            Here is how your glucose readings look for {formatDate(selectedDate)}.
          </p>
        </div>

        <div className="date-control">
          <label htmlFor="report-date">Report date</label>
          <input
            id="report-date"
            type="date"
            value={selectedDate}
            max={todayLocalDate()}
            onChange={(event) => setSelectedDate(event.target.value)}
          />
        </div>
      </div>

      <StatusMessage type="success" onDismiss={() => setNotice('')}>
        {notice}
      </StatusMessage>

      {error && (
        <div className="status status-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="button button-ghost button-small"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      )}

      <div className="quick-actions">
        <Link className="button button-primary" to={`/readings/new?date=${selectedDate}`}>
          + Add reading
        </Link>
        <Link className="button button-ghost" to="/readings">
          View all readings
        </Link>
      </div>

      <div className="report-grid">
        <ReportCard
          title="Daily report"
          description="The selected day"
          report={reports?.daily}
          loading={loading}
          emptyText="No readings recorded for this date."
        />
        <ReportCard
          title="Month to date"
          description="First of the month through the selected date"
          report={reports?.monthToDate}
          loading={loading}
          emptyText="No readings recorded in this part of the month."
        />
        <ReportCard
          title="Previous month"
          description="The complete previous calendar month"
          report={reports?.monthly}
          loading={loading}
          emptyText="No readings recorded last month."
        />
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Readings on {formatDate(selectedDate)}</h2>
            <p className="muted">Your four possible time slots are shown in order.</p>
          </div>
          <Link className="button button-ghost button-small" to={`/readings/new?date=${selectedDate}`}>
            Add reading
          </Link>
        </div>

        {loading ? (
          <p className="muted">
            <span className="spinner" aria-hidden="true" /> Loading readings…
          </p>
        ) : reports?.daily.readings.length > 0 ? (
          <ul className="reading-list">
            {reports.daily.readings.map((reading) => (
              <li key={reading.id} className="reading-item">
                <span className="reading-slot">{slotLabel(reading.slot)}</span>
                <span className="reading-value">
                  {reading.glucose_value} <small>mg/dl</small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="empty-state">
            <h3>No readings yet</h3>
            <p>Add the first reading for this date to start your daily report.</p>
            <Link className="button button-primary" to={`/readings/new?date=${selectedDate}`}>
              Add reading
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
