import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import Button from '../components/Button';
const demos = [
  ['Admin', 'admin'],
  ['Warden', 'warden'],
  ['Student', 'asha'],
  ['Mess manager', 'mess'],
  ['Security', 'security'],
  ['Maintenance', 'maintenance'],
];
export default function LoginPage() {
  const { login } = useAuth(),
    navigate = useNavigate(),
    [email, setEmail] = useState(''),
    [password, setPassword] = useState(''),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(email, password);
      navigate('/app');
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not sign in. Check the connection and try again.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-screen">
      <section className="login-intro">
        <div className="brand">
          <span className="brand-mark">H</span>
          <div>
            HostelDesk<small>Campus living, organised</small>
          </div>
        </div>
        <div className="intro-copy">
          <p className="eyebrow">A BETTER DAY IN THE HOSTEL</p>
          <h1>
            Less paperwork.
            <br />
            More room to live.
          </h1>
          <p>
            From the morning mess menu to a late visitor entry, keep the details of hostel life
            together.
          </p>
          <div className="campus-illustration" aria-hidden="true">
            <div className="building building-left">
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
            </div>
            <div className="building building-main">
              <span>SOUTH HOSTEL</span>
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <i />
              <b />
            </div>
            <div className="campus-tree">♧</div>
            <div className="campus-ground" />
          </div>
          <div className="intro-topics">
            <span>Rooms & residents</span>
            <span>Meals & dues</span>
            <span>Requests & repairs</span>
          </div>
        </div>
        <small className="login-credit">Hostel Management System · Group 4 · Section D</small>
      </section>
      <section className="login-form-side">
        <div className="login-card">
          <p className="eyebrow">YOUR CAMPUS WORKSPACE</p>
          <h2>Sign in to HostelDesk</h2>
          <p className="muted">Use your registered hostel account to continue.</p>
          <Alert>{error}</Alert>
          <form onSubmit={submit}>
            <label className="field">
              <span>Email address</span>
              <input
                type="email"
                name="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
              />
            </label>
            <Button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</Button>
          </form>
          <p className="login-help">
            Need an account or a password reset? Contact the hostel office.
          </p>
          <details className="demo-accounts">
            <summary>Explore with a sample account</summary>
            <p>
              These accounts contain synthetic data. Choose a role to fill the form, then sign in.
            </p>
            <div>
              {demos.map(([name, key]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setEmail(key + '@hostel.test');
                    setPassword('password');
                    setError('');
                  }}
                >
                  {name}
                </button>
              ))}
            </div>
            <small>Development only · password: password</small>
          </details>
        </div>
      </section>
    </main>
  );
}
