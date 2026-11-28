const statusNames = {
  ACTIVE: 'Active',
  AVAILABLE: 'Available',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  PAID: 'Paid',
  UNPAID: 'Unpaid',
  VACATED: 'Vacated',
  ENDED: 'Ended',
  MAINTENANCE: 'Maintenance',
  CLOSED: 'Closed',
  PRESENT: 'Present',
  ABSENT: 'Absent',
};
const moneyKeys = new Set([
  'amount',
  'paid_amount',
  'balance',
  'total_amount',
  'rate_per_day',
  'rebate',
  'extras',
  'amount_owed',
]);
const labels = {
  id: 'Ref',
  student_id: 'Student ref',
  room_id: 'Room ref',
  reg_no: 'Registration',
  allowed_year: 'Year rule',
  current_occupancy: 'Occupied',
  rate_per_day: 'Daily rate',
  total_amount: 'Total',
  paid_amount: 'Paid',
  balance: 'Balance',
  is_active: 'Access',
  from_date: 'From',
  to_date: 'Until',
  in_time: 'Arrival',
  out_time: 'Departure',
  entity_id: 'Record ref',
  roommates_summary: 'Roommates',
};
export function labelFor(key) {
  return labels[key] || key.replaceAll('_', ' ').replace(/^./, (c) => c.toUpperCase());
}
export function displayValue(key, value) {
  if (value === undefined || value === null || value === '')
    return key === 'allowed_year' ? 'All years' : '—';
  if (key === 'status')
    return (
      <span className={'status status-' + String(value).toLowerCase()}>
        {statusNames[value] || value}
      </span>
    );
  if (key === 'is_active')
    return (
      <span className={'status ' + (value ? 'status-active' : 'status-closed')}>
        {value ? 'Active' : 'Inactive'}
      </span>
    );
  if (moneyKeys.has(key))
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2,
    }).format(Number(value));
  if (/(_date|_at|_time)$/.test(key))
    return new Date(value.length === 10 ? value + 'T00:00:00' : value).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      ...(/(_at|_time)$/.test(key) ? { hour: '2-digit', minute: '2-digit' } : {}),
    });
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value).replaceAll('_', ' ');
}
export default function DataTable({ rows, columns, actions = [], onAction }) {
  if (!rows?.length)
    return (
      <div className="empty-state">
        <span className="empty-icon">□</span>
        <h3>No records here yet</h3>
        <p>Try changing the filters, or add a record when you are ready.</p>
      </div>
    );
  const keys = columns || Object.keys(rows[0]).filter((k) => k !== 'password_hash');
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            {keys.map((k) => (
              <th key={k} scope="col">
                {labelFor(k)}
              </th>
            ))}
            {actions.length > 0 && <th scope="col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={row.id || i}>
              {keys.map((k) => (
                <td key={k}>{displayValue(k, row[k])}</td>
              ))}
              {actions.length > 0 && (
                <td className="row-actions">
                  {actions
                    .filter((a) => !a.eligible || a.eligible(row))
                    .map((a) => (
                      <button
                        key={a.label}
                        onClick={() => onAction(a, row)}
                        className="text-button"
                      >
                        {a.label}
                      </button>
                    ))}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
