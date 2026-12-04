import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import StatusMessage from '../components/StatusMessage';
import { SLOTS } from '../constants';
import { todayLocalDate } from '../utils/date';

function validateForm(form) {
  const errors = {};

  if (!form.reading_date) {
    errors.reading_date = 'Please select a date.';
  } else if (form.reading_date > todayLocalDate()) {
    errors.reading_date = 'Date cannot be in the future.';
  }

  if (!form.slot) {
    errors.slot = 'Please select a time slot.';
  }

  if (form.glucose_value === '') {
    errors.glucose_value = 'Please enter a glucose value.';
  } else {
    const value = Number(form.glucose_value);

    if (!Number.isInteger(value) || value < 40 || value > 600) {
      errors.glucose_value = 'Value must be between 40 and 600 mg/dl.';
    }
  }

  return errors;
}

export default function ReadingForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isEdit = Boolean(id);
  const dateFromQuery = searchParams.get('date');

  const [form, setForm] = useState({
    reading_date: dateFromQuery || todayLocalDate(),
    slot: 'morning',
    glucose_value: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) {
      setForm({
        reading_date: dateFromQuery || todayLocalDate(),
        slot: 'morning',
        glucose_value: '',
      });
      return undefined;
    }

    let active = true;
    setLoading(true);
    setLoadError('');

    api
      .get(`/readings/${id}`)
      .then((data) => {
        if (active) {
          setForm({
            reading_date: data.reading.reading_date,
            slot: data.reading.slot,
            glucose_value: String(data.reading.glucose_value),
          });
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.message);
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
  }, [id, isEdit, dateFromQuery]);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const errors = validateForm(form);

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setSaving(true);

    const payload = {
      reading_date: form.reading_date,
      slot: form.slot,
      glucose_value: Number(form.glucose_value),
    };

    try {
      if (isEdit) {
        await api.put(`/readings/${id}`, payload);
      } else {
        await api.post('/readings', payload);
      }

      navigate('/readings', {
        state: { message: isEdit ? 'Reading updated.' : 'Reading added.' },
      });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="page-loading">
        <p>
          <span className="spinner" aria-hidden="true" /> Loading reading…
        </p>
      </div>
    );
  }

  if (loadError) {
    return (
      <section className="panel narrow-panel">
        <StatusMessage type="error">{loadError}</StatusMessage>
        <Link className="button button-ghost" to="/readings">
          Back to readings
        </Link>
      </section>
    );
  }

  return (
    <div className="narrow-panel">
      <Link className="back-link" to="/readings">
        ← Back to readings
      </Link>

      <div className="welcome-row">
        <div>
          <p className="eyebrow">{isEdit ? 'Update an entry' : 'New entry'}</p>
          <h1>{isEdit ? 'Edit reading' : 'Add a reading'}</h1>
          <p className="muted">
            Record one whole number for a time slot. You can have up to four readings per day.
          </p>
        </div>
      </div>

      <section className="panel">
        <StatusMessage type="error">{serverError}</StatusMessage>

        <form className="form" onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <div className="field">
              <label htmlFor="reading-date">Date</label>
              <input
                id="reading-date"
                name="reading_date"
                type="date"
                value={form.reading_date}
                max={todayLocalDate()}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.reading_date)}
                aria-describedby={fieldErrors.reading_date ? 'reading-date-error' : undefined}
              />
              {fieldErrors.reading_date && (
                <p className="field-error" id="reading-date-error">
                  {fieldErrors.reading_date}
                </p>
              )}
            </div>

            <div className="field">
              <label htmlFor="reading-slot">Time slot</label>
              <select
                id="reading-slot"
                name="slot"
                value={form.slot}
                onChange={handleChange}
                aria-invalid={Boolean(fieldErrors.slot)}
                aria-describedby={fieldErrors.slot ? 'reading-slot-error' : undefined}
              >
                {SLOTS.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
              {fieldErrors.slot && (
                <p className="field-error" id="reading-slot-error">
                  {fieldErrors.slot}
                </p>
              )}
            </div>
          </div>

          <div className="field">
            <label htmlFor="reading-glucose">Glucose value (mg/dl)</label>
            <input
              id="reading-glucose"
              name="glucose_value"
              type="number"
              inputMode="numeric"
              min="40"
              max="600"
              step="1"
              value={form.glucose_value}
              onChange={handleChange}
              placeholder="For example, 110"
              aria-invalid={Boolean(fieldErrors.glucose_value)}
              aria-describedby={
                fieldErrors.glucose_value ? 'reading-glucose-error' : 'reading-glucose-hint'
              }
            />
            {fieldErrors.glucose_value ? (
              <p className="field-error" id="reading-glucose-error">
                {fieldErrors.glucose_value}
              </p>
            ) : (
              <p className="field-hint" id="reading-glucose-hint">
                A whole number between 40 and 600.
              </p>
            )}
          </div>

          <div className="form-actions">
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Save reading'}
            </button>
            <Link className="button button-ghost" to="/readings">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
