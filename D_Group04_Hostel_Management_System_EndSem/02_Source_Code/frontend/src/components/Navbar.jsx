import { useEffect, useState } from 'react';
import client from '../api/client';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { rolePages, roleNames, slug } from '../config/pages';
const paths = {
  Overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Rooms: 'M4 21V3h16v18 M9 21v-5h6v5 M8 7h1 M15 7h1 M8 11h1 M15 11h1',
  Students:
    'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M22 21v-2a4 4 0 0 0-3-4 M16 3a4 4 0 0 1 0 8',
  Menu: 'M4 3v7a3 3 0 0 0 6 0V3 M7 3v18 M19 3v18 M19 3c-5 4-5 8 0 8',
  Fees: 'M3 5h18v14H3z M3 9h18 M7 15h3',
  Complaints: 'M12 3 2 21h20z M12 9v5 M12 17h.01',
  Notices: 'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5',
};
function icon(title) {
  const key = Object.keys(paths).find(
    (k) => title.includes(k) || title.toLowerCase().includes(k.toLowerCase().slice(0, -1))
  );
  return paths[key] || 'M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h4';
}
export default function Navbar() {
  const { user, logout } = useAuth(),
    navigate = useNavigate();
  const [newNotices, setNewNotices] = useState(0);
  useEffect(() => {
    let active = true;
    client
      .get('/notices?limit=100')
      .then(({ data }) => {
        if (active)
          setNewNotices(
            data.data.items.filter(
              (n) =>
                new Date(n.created_at) >
                new Date(localStorage.getItem('notices_seen_' + user.id) || 0)
            ).length
          );
      })
      .catch(() => {});
    const seen = () => setNewNotices(0);
    window.addEventListener('hostel-notices-seen', seen);
    return () => {
      active = false;
      window.removeEventListener('hostel-notices-seen', seen);
    };
  }, [user.id]);
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">H</span>
        <div>
          HostelDesk<small>Campus living, organised</small>
        </div>
      </div>
      <div className="workspace-label">{roleNames[user?.role]}</div>
      <nav aria-label="Main navigation">
        {(rolePages[user?.role] || []).map((p) => (
          <NavLink
            key={p.title}
            to={'/app/' + slug(p.title)}
            className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon(p.title)} />
            </svg>
            {p.title}
            {p.title === 'Notices' && newNotices > 0 && (
              <span className="nav-badge" aria-label={newNotices + ' unread notices'}>
                {newNotices}
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="profile">
          <div className="avatar">
            {user?.name
              ?.split(' ')
              .map((n) => n[0])
              .slice(0, 2)
              .join('')}
          </div>
          <div>
            <strong>{user?.name}</strong>
            <small>{user?.email}</small>
          </div>
        </div>
        <button
          className="logout-button"
          onClick={() => {
            logout();
            navigate('/login');
          }}
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
