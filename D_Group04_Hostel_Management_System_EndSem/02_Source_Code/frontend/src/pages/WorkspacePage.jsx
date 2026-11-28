import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import client from '../api/client';
import { useAuth } from '../context/AuthContext';
import { getPage, lookupEndpoints, roleNames } from '../config/pages';
import Navbar from '../components/Navbar';
import DataTable, { displayValue, labelFor } from '../components/DataTable';
import FormField from '../components/FormField';
import Button from '../components/Button';
import Alert from '../components/Alert';
import Dashboard, { NoticeBoard, OccupancyChart } from './Dashboard';
const unwrap = (p) => (Array.isArray(p) ? p : p?.items ? p.items : p ? [p] : []);
const recordName = (r) =>
  [
    r.id ? `#${r.id}` : '',
    r.student_name || r.visitor_name || r.name || r.title || r.plan_name || r.category,
    r.reg_no,
    r.room_number ? `${r.hostel_name || ''} · ${r.room_number}` : '',
    r.from_date,
    r.fee_type,
    r.status,
  ]
    .filter(Boolean)
    .join(' · ');
function enrich(r) {
  return r.amount !== undefined && r.paid_amount !== undefined
    ? { ...r, balance: Number(r.amount) - Number(r.paid_amount) }
    : r;
}
export default function WorkspacePage() {
  const { pageId } = useParams(),
    { user } = useAuth(),
    page = getPage(user.role, pageId),
    [rows, setRows] = useState([]),
    [busy, setBusy] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [values, setValues] = useState({}),
    [lookups, setLookups] = useState({}),
    [filters, setFilters] = useState({}),
    [draftFilters, setDraftFilters] = useState({}),
    [pageNumber, setPageNumber] = useState(1),
    [total, setTotal] = useState(null),
    [form, setForm] = useState(null),
    formRef = useRef(null),
    requestRef = useRef(0);
  const endpoint = page?.endpoint;
  const load = useCallback(async () => {
    if (!endpoint) return;
    const request = ++requestRef.current;
    setBusy(true);
    setError('');
    try {
      const { data } = await client.get(endpoint, {
        params: { ...filters, page: pageNumber, limit: 20 },
      });
      if (request === requestRef.current) {
        setRows(unwrap(data.data).map(enrich));
        if (endpoint === '/notices') {
          localStorage.setItem('notices_seen_' + user.id, new Date().toISOString());
          window.dispatchEvent(new Event('hostel-notices-seen'));
        }
        setTotal(data.data?.total ?? null);
      }
    } catch (err) {
      if (request === requestRef.current)
        setError(
          err.response?.data?.message ||
            'Could not load records. Check your connection and try again.'
        );
    } finally {
      if (request === requestRef.current) setBusy(false);
    }
  }, [endpoint, filters, pageNumber, user.id]);
  useEffect(() => {
    setFilters({});
    setDraftFilters({});
    setPageNumber(1);
    setForm(null);
    setValues({});
    setRows([]);
    setNotice('');
    return () => {
      requestRef.current++;
    };
  }, [pageId]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!page) return;
    let active = true;
    const sources = [
      ...new Set(
        [
          ...page.fields,
          ...(page.filters || []),
          ...(page.actions || []).flatMap((a) => a.fields),
          ...(page.headerActions || []).flatMap((a) => a.fields),
        ]
          .map((f) => f.source)
          .filter((s) => s && s !== 'records' && s !== 'years')
      ),
    ];
    setLookups({});
    Promise.all(
      sources.map(async (source) => {
        const url = lookupEndpoints[source];
        const all = [];
        for (let p = 1; p <= 100; p++) {
          const { data } = await client.get(url, { params: { limit: 100, page: p } });
          const items = unwrap(data.data);
          all.push(...items);
          if (items.length < 100 || Array.isArray(data.data)) break;
        }
        let items = all;
        if (source === 'maintenance') items = items.filter((r) => r.role === 'MAINTENANCE');
        if (source === 'wardens') items = items.filter((r) => r.role === 'WARDEN');
        if (source === 'vacantRooms' && user.role === 'STUDENT') {
          const [meRes, roomRes] = await Promise.all([
            client.get('/students/me').catch(() => null),
            client.get('/allotments/me').catch(() => null),
          ]);
          const me = meRes?.data?.data,
            currentRoomId = roomRes?.data?.data?.room_id;
          if (me)
            items = items.filter(
              (r) =>
                r.gender_type === me.gender &&
                (!r.allowed_year || r.allowed_year === me.year) &&
                r.id !== currentRoomId
            );
        }
        return [source, items];
      })
    )
      .then((entries) => {
        if (active) setLookups(Object.fromEntries(entries));
      })
      .catch(() => {
        if (active) setError('Some choices could not be loaded. Refresh before submitting a form.');
      });
    return () => {
      active = false;
    };
  }, [page, notice, user.role]);
  function options(f) {
    if (f.source === 'years')
      return Array.from({ length: 10 }, (_, i) => ({ value: i + 1, label: 'Year ' + (i + 1) }));
    if (f.source === 'records')
      return rows
        .filter((r) => !form?.eligible || form.eligible(r))
        .map((r) => ({ value: r.id, label: recordName(r) }));
    if (!f.source) return undefined;
    return (lookups[f.source] || []).map((r) => ({
      value: r.id,
      label:
        f.source === 'plans'
          ? `${r.name} · INR ${r.rate_per_day}/day · ${r.meals_per_day} meals`
          : f.source === 'vacantRooms'
            ? `${r.hostel_name} · ${r.room_number} · ${r.gender_type.toLowerCase()} · ${r.capacity - r.current_occupancy} free${r.allowed_year ? ' · Year ' + r.allowed_year : ''}`
            : f.source === 'menu'
              ? `${r.menu_date} · ${r.meal_type.toLowerCase()} · ${r.items}`
              : [r.name, r.reg_no].filter(Boolean).join(' · '),
    }));
  }
  function mapRowValues(action, row) {
    const v = {};
    if (row)
      for (const f of action.fields)
        v[f.name] =
          f.name === 'id' ? row.id : f.boolean ? String(row[f.name]) : (row[f.name] ?? '');
    return v;
  }
  function openForm(action, row) {
    setForm(
      action || {
        label: page.submitLabel || 'Add record',
        fields: page.fields,
        endpoint: page.postEndpoint || endpoint,
        method: 'post',
      }
    );
    setValues(row ? mapRowValues(action, row) : {});
    setError('');
    setNotice('');
    window.setTimeout(
      () => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      50
    );
  }
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const body = { ...form.staticBody };
      for (const f of form.fields) {
        const v = values[f.name];
        if (v === '' || v === undefined) {
          if (f.required === false) {
            if (f.nullable) body[f.name] = null;
            continue;
          }
        }
        body[f.name] = f.boolean ? v === 'true' : f.type === 'number' || f.numeric ? Number(v) : v;
      }
      const url = form.endpoint.replace(':id', body.id);
      delete body.id;
      const { data: saved } = await client[form.method](url, body);
      setNotice(
        saved?.data?.copiedCount !== undefined
          ? `${saved.data.copiedCount} menu items copied.`
          : form.method === 'delete'
            ? saved?.message || 'Record cancelled.'
            : form.method === 'post'
              ? 'Record saved.'
              : 'Changes saved.'
      );
      setForm(null);
      setValues({});
      await load();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save. Check the details and try again.');
    } finally {
      setSaving(false);
    }
  }
  async function exportCsv() {
    setSaving(true);
    setError('');
    try {
      let all = [];
      for (let p = 1; p <= 1000; p++) {
        const { data } = await client.get(endpoint, {
          params: { ...filters, page: p, limit: 100 },
        });
        const batch = unwrap(data.data);
        all = all.concat(batch.map(enrich));
        if (Array.isArray(data.data) || batch.length < 100) break;
      }
      const cols = page.columns,
        quote = (x) =>
          '"' +
          String(x ?? '')
            .replace(/^[=+@-]/, "'")
            .replaceAll('"', '""') +
          '"',
        csv = [
          cols.map(labelFor).map(quote).join(','),
          ...all.map((r) => cols.map((k) => quote(r[k])).join(',')),
        ].join('\r\n');
      const url = URL.createObjectURL(
        new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = pageId + '.csv';
      a.click();
      URL.revokeObjectURL(url);
      setNotice(`${all.length} records exported.`);
    } catch {
      setError('Export failed. Please try again.');
    } finally {
      setSaving(false);
    }
  }
  const fields = form?.fields || [];
  return (
    <div className="app-shell">
      <Navbar />
      <main className="workspace">
        <div className="topbar">
          <span>{roleNames[user.role]}</span>
          <time>
            {new Date().toLocaleDateString('en-IN', {
              weekday: 'short',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </time>
        </div>
        {!page ? (
          <section className="panel empty-state">
            <h1>Page unavailable</h1>
            <p>This page is not available in your workspace.</p>
            <Link to="/app/overview">Return to overview</Link>
          </section>
        ) : (
          <>
            <header className="page-header">
              <div>
                <p className="eyebrow">
                  HOSTELDESK / {page.kind === 'dashboard' ? 'HOME' : 'WORKSPACE'}
                </p>
                <h1>{page.title}</h1>
                <p className="muted">{page.description}</p>
              </div>
              <div className="header-actions">
                {page.export && (
                  <Button variant="secondary" disabled={saving} onClick={exportCsv}>
                    Export CSV
                  </Button>
                )}
                {(page.headerActions || []).map((a) => (
                  <Button key={a.label} variant="secondary" onClick={() => openForm(a)}>
                    {a.label}
                  </Button>
                ))}
                {page.fields.length > 0 && (
                  <Button onClick={() => openForm(null)}>{page.submitLabel || 'Add record'}</Button>
                )}
              </div>
            </header>
            <Alert>{error}</Alert>
            <Alert kind="success">{notice}</Alert>
            {form && (
              <section className="panel form-panel" ref={formRef}>
                <div className="panel-heading">
                  <div>
                    <h2>{form.label}</h2>
                    <p>{form.confirm || 'Fields marked * are required.'}</p>
                  </div>
                  <button className="text-button" disabled={saving} onClick={() => setForm(null)}>
                    Cancel
                  </button>
                </div>
                <form className="form-grid" onSubmit={submit}>
                  {fields.map((f) => (
                    <FormField
                      key={f.name}
                      field={f}
                      value={values[f.name] ?? ''}
                      options={options(f)}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        if (f.name === 'id') {
                          const picked = rows.find((r) => String(r.id) === String(nextVal));
                          if (picked) {
                            setValues(mapRowValues(form, picked));
                            return;
                          }
                        }
                        setValues((v) => ({ ...v, [f.name]: nextVal }));
                      }}
                    />
                  ))}
                  <div className="form-actions">
                    <Button disabled={saving}>{saving ? 'Saving…' : form.label}</Button>
                  </div>
                </form>
              </section>
            )}
            {page.filters && (
              <form
                className="filter-bar"
                onSubmit={(e) => {
                  e.preventDefault();
                  setFilters(
                    Object.fromEntries(Object.entries(draftFilters).filter(([, v]) => v !== ''))
                  );
                  setPageNumber(1);
                }}
              >
                {page.filters.map((f) => (
                  <FormField
                    key={f.name}
                    field={f}
                    value={draftFilters[f.name] ?? ''}
                    options={options(f)}
                    onChange={(e) => setDraftFilters((v) => ({ ...v, [f.name]: e.target.value }))}
                  />
                ))}
                <Button variant="secondary">Apply filters</Button>
                <button
                  type="button"
                  className="text-button"
                  onClick={() => {
                    setDraftFilters({});
                    setFilters({});
                    setPageNumber(1);
                  }}
                >
                  Reset
                </button>
              </form>
            )}
            {busy ? (
              <div className="loading" role="status">
                <span className="spinner" />
                Loading your workspace…
              </div>
            ) : page.kind === 'dashboard' ? (
              <Dashboard metrics={rows} />
            ) : (
              <>
                {page.kind === 'occupancy' && rows.length > 0 && (
                  <section className="panel">
                    <OccupancyChart rows={rows} />
                  </section>
                )}
                <section className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>
                        {page.kind === 'profile'
                          ? 'Your details'
                          : page.kind === 'notices'
                            ? 'Latest notices'
                            : page.kind === 'menu'
                              ? 'Meal schedule'
                              : 'Records'}
                      </h2>
                      <p>
                        {page.single
                          ? 'Registered hostel information'
                          : `${rows.length} shown${total !== null ? ' · ' + total + ' total' : ''}`}
                      </p>
                    </div>
                    <button className="refresh-button" onClick={load}>
                      Refresh
                    </button>
                  </div>
                  {page.kind === 'profile' && rows.length ? (
                    <dl className="profile-details">
                      {page.columns.map((k) => (
                        <div key={k}>
                          <dt>{labelFor(k)}</dt>
                          <dd>{displayValue(k, rows[0][k])}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : page.kind === 'notices' ? (
                    <NoticeBoard rows={rows} />
                  ) : (
                    <DataTable
                      rows={rows}
                      columns={page.columns}
                      actions={page.actions}
                      onAction={openForm}
                    />
                  )}{' '}
                  {!page.single && (
                    <div className="pagination">
                      <span>Page {pageNumber}</span>
                      <div>
                        <button
                          disabled={pageNumber === 1}
                          onClick={() => setPageNumber((p) => p - 1)}
                        >
                          Previous
                        </button>
                        <button
                          disabled={total !== null ? pageNumber * 20 >= total : rows.length < 20}
                          onClick={() => setPageNumber((p) => p + 1)}
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
