function toDateOnly(value) {
  return new Date(`${value}T00:00:00Z`);
}

function daysBetweenInclusive(start, end) {
  if (!start || !end || start > end) return 0;
  return Math.floor((toDateOnly(end) - toDateOnly(start)) / 86400000) + 1;
}

module.exports = { daysBetweenInclusive };
