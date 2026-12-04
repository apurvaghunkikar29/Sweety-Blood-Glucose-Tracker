import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusMessage from '../components/StatusMessage';
import { slotLabel } from '../constants';
import { formatDate } from '../utils/date';

export default function Readings() {
  const location = useLocation();
  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(location.state?.message || '');
  const [reloadKey, setReloadKey] = useState(0);
  const [readingToDelete, setReadingToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (location.state?.message) {
      setNotice(location.state.message);
    }
  }, [location.state]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    api
      .get('/readings')
      .then((data) => {
        if (active) {
          setReadings(data.readings);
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
  }, [reloadKey]);

  async function handleDelete() {
    if (!readingToDelete) {
      return;
    }

    setDeleting(true);
    setError('');

    try {
      await api.delete(`/readings/${readingToDelete.id}`);
      setReadings((current) => current.filter((reading) => reading.id !== readingToDelete.id));
      setNotice('Reading deleted.');
      setReadingToDelete(null);
    } catch (deleteError) {
      setError(deleteError.message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="welcome-row">
        <div>
          <p className="eyebrow">Your history</p>
          <h1>All readings</h1>
          <p className="muted">Review, edit, or remove a reading. Only you can see these entries.</p>
        </div>

        <Link className="button button-primary" to="/readings/new">
          + Add reading
        </Link>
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

      <section className="panel">
        {loading ? (
          <p className="muted">
            <span className="spinner" aria-hidden="true" /> Loading readings…
          </p>
        ) : readings.length === 0 ? (
          <div className="empty-state">
            <h3>No readings yet</h3>
            <p>Once you add a reading, it will appear here.</p>
            <Link className="button button-primary" to="/readings/new">
              Add your first reading
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Time slot</th>
                  <th scope="col">Glucose</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {readings.map((reading) => (
                  <tr key={reading.id}>
                    <td>{formatDate(reading.reading_date)}</td>
                    <td>{slotLabel(reading.slot)}</td>
                    <td>
                      <strong>{reading.glucose_value}</strong> mg/dl
                    </td>
                    <td>
                      <div className="actions">
                        <Link
                          className="button button-ghost button-small"
                          to={`/readings/${reading.id}/edit`}
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="button button-danger button-small"
                          onClick={() => setReadingToDelete(reading)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(readingToDelete)}
        title="Delete this reading?"
        message={
          readingToDelete
            ? `Your ${slotLabel(readingToDelete.slot)} reading of ${readingToDelete.glucose_value} mg/dl on ${formatDate(
                readingToDelete.reading_date
              )} will be permanently deleted.`
            : ''
        }
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setReadingToDelete(null)}
      />
    </>
  );
}
