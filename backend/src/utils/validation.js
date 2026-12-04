const { isValidDateString, isFutureDate } = require('./dates');

const SLOTS = ['morning', 'after_breakfast', 'after_lunch', 'after_dinner'];

const SLOT_LABELS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function normalizeEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

function duplicateSlotMessage(slot) {
  const article = slot.startsWith('after_') ? 'an' : 'a';
  return `You already have ${article} ${SLOT_LABELS[slot]} reading for this date.`;
}

function validateReadingInput(body) {
  const errors = [];
  const readingDate = body.reading_date;
  const slot = body.slot;
  const rawGlucoseValue = body.glucose_value;
  let glucoseValue = null;

  if (!readingDate) {
    errors.push('Please select a date.');
  } else if (!isValidDateString(readingDate)) {
    errors.push('Please enter a valid date.');
  } else if (isFutureDate(readingDate)) {
    errors.push('Date cannot be in the future.');
  }

  if (!SLOTS.includes(slot)) {
    errors.push('Please select a valid time slot.');
  }

  if (rawGlucoseValue === undefined || rawGlucoseValue === null || rawGlucoseValue === '') {
    errors.push('Please enter a glucose value.');
  } else {
    const numericValue = typeof rawGlucoseValue === 'number' ? rawGlucoseValue : Number(rawGlucoseValue);

    if (!Number.isInteger(numericValue) || numericValue < 40 || numericValue > 600) {
      errors.push('Value must be between 40 and 600 mg/dl.');
    } else {
      glucoseValue = numericValue;
    }
  }

  return {
    errors,
    values: { reading_date: readingDate, slot, glucose_value: glucoseValue },
  };
}

function validateRegistrationInput(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name) {
    errors.push('Please enter your name.');
  } else if (name.length < 2 || name.length > 100) {
    errors.push('Name must be between 2 and 100 characters.');
  }

  if (!email) {
    errors.push('Please enter your email.');
  } else if (email.length > 255 || !EMAIL_PATTERN.test(email)) {
    errors.push('Please enter a valid email address.');
  }

  if (!password) {
    errors.push('Please enter a password.');
  } else if (password.length < 8) {
    errors.push('Password must be at least 8 characters.');
  } else if (password.length > 72) {
    errors.push('Password must be 72 characters or fewer.');
  }

  return { errors, values: { name, email, password } };
}

function validateLoginInput(body) {
  const errors = [];
  const email = normalizeEmail(body.email);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!email) {
    errors.push('Please enter your email.');
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.push('Please enter a valid email address.');
  }

  if (!password) {
    errors.push('Please enter your password.');
  }

  return { errors, values: { email, password } };
}

module.exports = {
  SLOTS,
  SLOT_LABELS,
  duplicateSlotMessage,
  validateReadingInput,
  validateRegistrationInput,
  validateLoginInput,
};
