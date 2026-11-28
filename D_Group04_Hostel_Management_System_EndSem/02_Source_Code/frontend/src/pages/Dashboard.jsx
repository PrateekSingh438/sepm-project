import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { rolePages, slug } from '../config/pages';
import { displayValue } from '../components/DataTable';
export function OccupancyChart({ rows }) {
  return (
    <div className="occupancy-chart">
      {rows.map((r) => (
        <div className="occupancy-row" key={r.hostel_id}>
          <div>
            <strong>{r.name}</strong>
            <span>
              {r.current_occupancy} / {r.total_capacity} beds occupied
            </span>
          </div>
          <meter
            min="0"
            max={r.total_capacity || 1}
            value={r.current_occupancy}
            aria-label={r.name + ' occupancy'}
          />
          <small>{r.vacant_beds} vacant beds</small>
        </div>
      ))}
    </div>
  );
}
export function NoticeBoard({ rows }) {
  return (
    <div className="notice-list">
      {rows.length ? (
        rows.map((n) => (
          <article className="notice-item" key={n.id}>
            <div className="notice-date">
              {new Date(n.created_at).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              })}
            </div>
            <div>
              <h3>{n.title}</h3>
              <p>{n.content}</p>
              <small>{n.posted_by_name}</small>
            </div>
          </article>
        ))
      ) : (
        <p className="empty-state">No notices have been published.</p>
      )}
    </div>
  );
}
export default function Dashboard({ metrics }) {
  const { user } = useAuth(),
    [notices, setNotices] = useState([]),
    [occupancy, setOccupancy] = useState([]),
    [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const n = await client.get('/notices?limit=3');
        if (active) setNotices(n.data.data.items);
        if (['ADMIN', 'WARDEN'].includes(user.role)) {
          const r = await client.get('/reports/occupancy');
          if (active) setOccupancy(r.data.data);
        }
      } catch {
        if (active)
          setError('Some overview details could not be loaded. Refresh the page to try again.');
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user.role]);
  const pages = rolePages[user.role].filter((p) => p.kind !== 'dashboard');
  const tasks = {
    ADMIN: ['Students', 'Allotments', 'Fees'],
    WARDEN: ['Leave approvals', 'Room changes', 'Complaints'],
    STUDENT: ['Leave', 'Mess menu', 'Complaints'],
    MESS_MANAGER: ['Attendance', 'Menu', 'Generate bills'],
    SECURITY: ['Visitor log', 'Today’s outpasses'],
    MAINTENANCE: ['Assigned complaints'],
  };
  return (
    <>
      <section className="welcome-strip">
        <div>
          <p className="eyebrow">YOUR HOSTEL AT A GLANCE</p>
          <h2>Hello, {user.name.split(' ')[0]}.</h2>
          <p>
            {user.role === 'STUDENT'
              ? 'Your room, meals and requests, all in one place.'
              : 'Here is what needs attention around the hostel today.'}
          </p>
        </div>
        <span className="welcome-symbol" aria-hidden="true">
          H
        </span>
      </section>
      <div className="metrics">
        {metrics.map((m, i) => (
          <article key={m.label} className={'metric metric-' + m.tone}>
            <span className="metric-label">{m.label}</span>
            <strong>
              {m.label === 'Outstanding dues' ? displayValue('amount', m.value) : m.value}
            </strong>
            <small>{m.hint}</small>
            <span className="metric-index" aria-hidden="true">
              {['◫', '◉', '◷', '◇'][i]}
            </span>
          </article>
        ))}
      </div>
      {error && <p className="alert alert-error">{error}</p>}
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>{occupancy.length ? 'Across the hostel' : 'Your next task'}</h2>
              <p>
                {occupancy.length
                  ? 'Bed availability by block'
                  : 'Quick access to your everyday work'}
              </p>
            </div>
          </div>
          {occupancy.length ? (
            <OccupancyChart rows={occupancy} />
          ) : (
            <div className="task-list">
              {(tasks[user.role] || []).map((title) => {
                const p = pages.find((p) => p.title === title);
                return (
                  p && (
                    <Link key={title} to={'/app/' + slug(title)}>
                      <strong>{title}</strong>
                      <span>{p.description}</span>
                    </Link>
                  )
                );
              })}
            </div>
          )}
          {occupancy.length > 0 && (
            <div className="panel-footer">
              <Link to="/app/rooms">View rooms and availability</Link>
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Notice board</h2>
              <p>From the hostel office</p>
            </div>
            <Link to="/app/notices" className="text-button">
              View all
            </Link>
          </div>
          <NoticeBoard rows={notices} />
        </section>
      </div>
      <section className="workspace-note">
        <strong>Need a hand?</strong>
        <span>
          {user.role === 'STUDENT'
            ? 'For room or profile corrections, contact the warden office. For a repair, create a complaint.'
            : 'Use the navigation to open a workspace. Record changes there so the next team has the latest information.'}
        </span>
      </section>
    </>
  );
}
