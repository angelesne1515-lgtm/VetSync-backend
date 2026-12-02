
export const toDate = (value) => new Date(`${value}T00:00:00.000Z`);

export const toTime = (value) =>
  new Date(`1970-01-01T${value.length === 5 ? `${value}:00` : value}.000Z`);

export const formatDate = (date) => (date ? date.toISOString().slice(0, 10) : null);

export const formatTime = (date) => (date ? date.toISOString().slice(11, 19) : null);
