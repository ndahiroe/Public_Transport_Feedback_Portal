'use client';
import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { api } from '../lib/api';
import {
  Bus, LayoutDashboard, MessageSquare, BarChart2, MapPin, PenLine,
  LogOut, Star, Trash2, Plus, ShieldCheck, User, TrendingUp,
  Users, CheckCircle, XCircle, Mail, Lock, Calendar, Route,
  ChevronRight, AlertCircle
} from 'lucide-react';

type RouteType = { id: number; name: string };
type Feedback = { id: number; route: number; route_name: string; rating: number; comment: string; trip_date: string; user_id?: string };
type Analytics = { id: number; name: string; average_rating: number | null; total_feedback: number };
type Tab = 'dashboard' | 'feedback' | 'analytics' | 'routes' | 'submit';

export default function Home() {
  const [session, setSession] = useState<any>(null);
  const [role, setRole] = useState<string | null>(null);
  const [routes, setRoutes] = useState<RouteType[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [analytics, setAnalytics] = useState<Analytics[]>([]);
  const [tab, setTab] = useState<Tab>('submit');
  const [route, setRoute] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [tripDate, setTripDate] = useState(new Date().toISOString().slice(0, 10));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newRouteName, setNewRouteName] = useState('');
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'info' | 'success' | 'error'>('info');
  const [busy, setBusy] = useState(false);
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [showPassword, setShowPassword] = useState(false);

  function notify(msg: string, type: 'info' | 'success' | 'error' = 'info') {
    setMessage(msg); setMessageType(type);
    setTimeout(() => setMessage(''), 5000);
  }

  async function loadData(userRole: string) {
    try {
      const [r, f] = await Promise.all([api('routes/'), api('feedback/')]);
      setRoutes(r.results || r);
      setFeedback(f.results || f);
      if (userRole === 'admin') {
        const a = await api('analytics/route-ratings/');
        setAnalytics(a);
      }
    } catch (e: any) { notify(e.message, 'error'); }
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) return;
    api('me/').then(me => {
      const userRole = me.role || 'passenger';
      setRole(userRole);
      setTab(userRole === 'admin' ? 'dashboard' : 'submit');
      loadData(userRole);
    }).catch((e) => {
      notify(e.message || 'Failed to connect to API. Check NEXT_PUBLIC_API_URL.', 'error');
      setRole('passenger');
      setTab('submit');
    });
  }, [session]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) notify(error.message, 'error');
  }

  async function signUp(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: email.split('@')[0] } } });
    setBusy(false);
    if (error) notify(error.message, 'error');
    else notify('Account created! Check your email to confirm, then sign in.', 'success');
  }

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage('');
    try {
      await api('feedback/', { method: 'POST', body: JSON.stringify({ route: Number(route), rating, comment, trip_date: tripDate }) });
      notify('Feedback submitted successfully!', 'success');
      setComment(''); setRoute('');
      await loadData(role!);
    } catch (err: any) { notify(err.message, 'error'); }
    finally { setBusy(false); }
  }

  async function createRoute(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      await api('routes/', { method: 'POST', body: JSON.stringify({ name: newRouteName }) });
      setNewRouteName(''); notify('Route created successfully!', 'success');
      await loadData(role!);
    } catch (err: any) { notify(err.message, 'error'); }
    finally { setBusy(false); }
  }

  async function deleteRoute(id: number) {
    if (!confirm('Delete this route and all its feedback?')) return;
    try { await api(`routes/${id}/`, { method: 'DELETE' }); await loadData(role!); notify('Route deleted.', 'success'); }
    catch (err: any) { notify(err.message, 'error'); }
  }

  async function deleteFeedback(id: number) {
    try { await api(`feedback/${id}/`, { method: 'DELETE' }); await loadData(role!); notify('Feedback deleted.', 'success'); }
    catch (err: any) { notify(err.message, 'error'); }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null); setRole(null); setFeedback([]); setAnalytics([]); setRoutes([]);
  }

  const AlertIcon = messageType === 'error' ? XCircle : messageType === 'success' ? CheckCircle : AlertCircle;

  // ── Auth Screen ──
  if (!session) return (
    <div className="auth-page">
      <div className="auth-brand">
        <div className="auth-brand-logo"><Bus size={28} color="white" /></div>
        <h1>Public Transport Feedback Portal</h1>
        <p>Help improve public transport in Rwanda by sharing your trip experience.</p>
        <div className="auth-brand-features">
          <div className="auth-brand-feature"><span><Star size={16} /></span><span>Rate your trips from 1 to 5 stars</span></div>
          <div className="auth-brand-feature"><span><BarChart2 size={16} /></span><span>Analytics and insights for admins</span></div>
          <div className="auth-brand-feature"><span><ShieldCheck size={16} /></span><span>Secure authentication via Supabase</span></div>
          <div className="auth-brand-feature"><span><MapPin size={16} /></span><span>10 routes across Rwanda</span></div>
        </div>
      </div>
      <div className="auth-form-side">
        <div className="auth-form-box">
          <h2>{authMode === 'signin' ? 'Welcome back' : 'Create account'}</h2>
          <p className="subtitle">{authMode === 'signin' ? 'Sign in to your account to continue.' : 'New accounts receive the passenger role.'}</p>
          <div className="auth-tabs">
            <button className={`auth-tab ${authMode === 'signin' ? 'active' : ''}`} onClick={() => setAuthMode('signin')}>Sign In</button>
            <button className={`auth-tab ${authMode === 'signup' ? 'active' : ''}`} onClick={() => setAuthMode('signup')}>Sign Up</button>
          </div>
          {message && <div className={`alert alert-${messageType}`}><AlertIcon size={16} />{message}</div>}
          <form onSubmit={authMode === 'signin' ? signIn : signUp}>
            <div className="field">
              <label>Email address</label>
              <div className="input-icon-wrap"><Mail size={16} className="input-icon" /><input type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required style={{ paddingLeft: 40 }} /></div>
            </div>
            <div className="field">
              <label>Password</label>
              <div className="input-icon-wrap">
                <Lock size={16} className="input-icon" />
                <input type={showPassword ? 'text' : 'password'} placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} style={{ paddingLeft: 40, paddingRight: 40 }} />
                <button type="button" className="input-icon-right" onClick={() => setShowPassword(!showPassword)}>{showPassword ? <XCircle size={16} /> : <CheckCircle size={16} />}</button>
              </div>
            </div>
            <button className="btn btn-primary btn-full" disabled={busy}>{busy ? 'Please wait…' : authMode === 'signin' ? 'Sign In' : 'Create Account'}</button>
          </form>
          <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-muted)' }}>
            {authMode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
            <button style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer', fontSize: 13 }} onClick={() => setAuthMode(authMode === 'signin' ? 'signup' : 'signin')}>
              {authMode === 'signin' ? 'Sign up' : 'Sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );

  // ── Loading ──
  if (!role) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16 }}>
      <Bus size={48} color="var(--primary)" />
      <p style={{ color: 'var(--text-muted)' }}>Loading your dashboard…</p>
    </div>
  );

  const userEmail = session?.user?.email || '';
  const initials = userEmail.slice(0, 2).toUpperCase();
  const totalFeedback = feedback.length;
  const avgRating = totalFeedback ? (feedback.reduce((s, f) => s + f.rating, 0) / totalFeedback).toFixed(1) : '—';

  // ── Admin Layout with Sidebar ──
  if (role === 'admin') return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="sidebar-logo-icon"><Bus size={22} color="white" /></div>
            <div className="sidebar-logo-text">Transport Portal<span>Admin Dashboard</span></div>
          </div>
        </div>
        <div className="sidebar-user">
          <div className="sidebar-avatar">{initials}</div>
          <div className="sidebar-user-info">
            <div className="sidebar-user-email">{userEmail}</div>
            <span className="sidebar-role-badge admin"><ShieldCheck size={10} style={{ display: 'inline', marginRight: 3 }} />Admin</span>
          </div>
        </div>
        <nav className="sidebar-nav">
          <div className="sidebar-section">Main</div>
          <button className={`nav-item ${tab === 'dashboard' ? 'active' : ''}`} onClick={() => setTab('dashboard')}><LayoutDashboard size={17} className="nav-item-icon" />Dashboard</button>
          <button className={`nav-item ${tab === 'feedback' ? 'active' : ''}`} onClick={() => setTab('feedback')}><MessageSquare size={17} className="nav-item-icon" />All Feedback</button>
          <button className={`nav-item ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}><BarChart2 size={17} className="nav-item-icon" />Analytics</button>
          <div className="sidebar-section">Management</div>
          <button className={`nav-item ${tab === 'routes' ? 'active' : ''}`} onClick={() => setTab('routes')}><MapPin size={17} className="nav-item-icon" />Manage Routes</button>
          <button className={`nav-item ${tab === 'submit' ? 'active' : ''}`} onClick={() => setTab('submit')}><PenLine size={17} className="nav-item-icon" />Submit Feedback</button>
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item" onClick={signOut} style={{ color: '#f87171' }}><LogOut size={17} className="nav-item-icon" />Sign Out</button>
        </div>
      </aside>

      <div className="main-content">
        <div className="topbar">
          <div className="topbar-title">
            {tab === 'dashboard' && 'Dashboard'}
            {tab === 'feedback' && 'All Feedback'}
            {tab === 'analytics' && 'Route Analytics'}
            {tab === 'routes' && 'Manage Routes'}
            {tab === 'submit' && 'Submit Feedback'}
          </div>
          <div className="topbar-right">
            <span className="badge badge-yellow"><ShieldCheck size={12} style={{ marginRight: 4 }} />Admin</span>
          </div>
        </div>

        <div className="page-content">
          {message && <div className={`alert alert-${messageType}`}><AlertIcon size={16} />{message}</div>}

          {/* Dashboard Tab */}
          {tab === 'dashboard' && <>
            <div className="stats-grid">
              <div className="stat-card"><div className="stat-card-icon blue"><MapPin size={22} color="#2563eb" /></div><div className="stat-card-value">{routes.length}</div><div className="stat-card-label">Total Routes</div></div>
              <div className="stat-card"><div className="stat-card-icon green"><MessageSquare size={22} color="#16a34a" /></div><div className="stat-card-value">{totalFeedback}</div><div className="stat-card-label">Total Feedback</div></div>
              <div className="stat-card"><div className="stat-card-icon yellow"><Star size={22} color="#d97706" /></div><div className="stat-card-value">{avgRating}</div><div className="stat-card-label">Average Rating</div></div>
              <div className="stat-card"><div className="stat-card-icon purple"><Users size={22} color="#7c3aed" /></div><div className="stat-card-value">{new Set(feedback.map(f => f.user_id)).size}</div><div className="stat-card-label">Unique Passengers</div></div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">Recent Feedback</span><button className="btn btn-secondary btn-sm" onClick={() => setTab('feedback')}>View All <ChevronRight size={14} /></button></div>
              <div className="card-body" style={{ padding: 0 }}>
                {feedback.slice(0, 5).length === 0
                  ? <div className="empty-state"><MessageSquare size={40} color="var(--text-muted)" /><h3>No feedback yet</h3></div>
                  : feedback.slice(0, 5).map(f => (
                    <div key={f.id} style={{ padding: '14px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div><div style={{ fontWeight: 600, fontSize: 14 }}>{f.route_name}</div><div style={{ fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}><Calendar size={12} />{f.trip_date}</div></div>
                      <div className="stars-display">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</div>
                    </div>
                  ))}
              </div>
            </div>
          </>}

          {/* All Feedback Tab */}
          {tab === 'feedback' && <div className="card">
            <div className="card-header"><span className="card-title">All Feedback ({feedback.length})</span></div>
            <div className="card-body">
              {feedback.length === 0
                ? <div className="empty-state"><MessageSquare size={40} color="var(--text-muted)" /><h3>No feedback yet</h3><p>Passengers haven't submitted any feedback yet.</p></div>
                : feedback.map(f => (
                  <div className="feedback-item" key={f.id}>
                    <div className="feedback-item-header">
                      <span className="feedback-route"><MapPin size={14} style={{ display: 'inline', marginRight: 4 }} />{f.route_name}</span>
                      <span className="stars-display">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</span>
                    </div>
                    <p className="feedback-comment">{f.comment || 'No comment provided.'}</p>
                    <div className="feedback-meta">
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} />{f.trip_date}</span>
                      <button className="btn btn-danger btn-sm" onClick={() => deleteFeedback(f.id)}><Trash2 size={13} />Delete</button>
                    </div>
                  </div>
                ))}
            </div>
          </div>}

          {/* Analytics Tab */}
          {tab === 'analytics' && <div className="card">
            <div className="card-header"><span className="card-title"><TrendingUp size={18} style={{ display: 'inline', marginRight: 8 }} />Average Rating per Route</span></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Route</th><th>Avg Rating</th><th>Total Feedback</th><th>Score</th></tr></thead>
                <tbody>
                  {analytics.length === 0
                    ? <tr><td colSpan={5} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No data yet</td></tr>
                    : analytics.map((a, i) => (
                      <tr key={a.id}>
                        <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{i + 1}</td>
                        <td style={{ fontWeight: 600 }}><MapPin size={13} style={{ display: 'inline', marginRight: 6, color: 'var(--primary)' }} />{a.name}</td>
                        <td><span className="stars-display" style={{ fontSize: 13 }}>{'★'.repeat(Math.round(a.average_rating || 0))}</span> <strong>{a.average_rating != null ? Number(a.average_rating).toFixed(1) : '—'}</strong></td>
                        <td><span className="badge badge-blue">{a.total_feedback}</span></td>
                        <td>
                          <div style={{ background: 'var(--border)', borderRadius: 4, height: 8, width: 120 }}>
                            <div style={{ background: 'var(--primary)', borderRadius: 4, height: 8, width: `${((a.average_rating || 0) / 5) * 100}%` }} />
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>}

          {/* Manage Routes Tab */}
          {tab === 'routes' && <>
            <div className="card">
              <div className="card-header"><span className="card-title">Add New Route</span></div>
              <div className="card-body">
                <form onSubmit={createRoute} style={{ display: 'flex', gap: 12 }}>
                  <div className="field" style={{ flex: 1, marginBottom: 0 }}><input placeholder="e.g. Kigali – Musanze" value={newRouteName} onChange={e => setNewRouteName(e.target.value)} required /></div>
                  <button className="btn btn-primary" disabled={busy}><Plus size={16} />Add Route</button>
                </form>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">All Routes ({routes.length})</span></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>ID</th><th>Route Name</th><th>Actions</th></tr></thead>
                  <tbody>
                    {routes.map(r => (
                      <tr key={r.id}>
                        <td style={{ color: 'var(--text-muted)' }}>#{r.id}</td>
                        <td style={{ fontWeight: 600 }}><MapPin size={13} style={{ display: 'inline', marginRight: 6, color: 'var(--primary)' }} />{r.name}</td>
                        <td><button className="btn btn-danger btn-sm" onClick={() => deleteRoute(r.id)}><Trash2 size={13} />Delete</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>}

          {/* Submit Feedback Tab */}
          {tab === 'submit' && <div className="card" style={{ maxWidth: 600 }}>
            <div className="card-header"><span className="card-title"><PenLine size={18} style={{ display: 'inline', marginRight: 8 }} />Submit Trip Feedback</span></div>
            <div className="card-body">
              <form onSubmit={submitFeedback}>
                <div className="field"><label>Transport Route</label>
                  <select required value={route} onChange={e => setRoute(e.target.value)}>
                    <option value="">Choose a route…</option>
                    {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
                <div className="field"><label>Trip Date</label><input type="date" value={tripDate} onChange={e => setTripDate(e.target.value)} required /></div>
                <div className="field"><label>Rating</label>
                  <div className="stars-input">
                    {[1,2,3,4,5].map(n => <button type="button" key={n} className={`star-btn ${n <= rating ? 'active' : ''}`} onClick={() => setRating(n)}>★</button>)}
                  </div>
                </div>
                <div className="field"><label>Comment</label><textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Describe your trip experience…" maxLength={1000} /></div>
                <button className="btn btn-primary" disabled={busy || !route}>{busy ? 'Submitting…' : <><CheckCircle size={16} />Submit Feedback</>}</button>
              </form>
            </div>
          </div>}
        </div>
      </div>
    </div>
  );

  // ── Passenger Layout ──
  return (
    <div className="passenger-shell">
      <div className="passenger-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 52, height: 52, background: 'rgba(255,255,255,.2)', borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Bus size={28} color="white" /></div>
          <div>
            <h1>Transport Feedback Portal</h1>
            <p>Rate your trips and help improve public transport.</p>
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <span className="badge" style={{ background: 'rgba(255,255,255,.2)', color: 'white', display: 'flex', alignItems: 'center', gap: 6 }}><User size={12} />Passenger</span>
          <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,.15)', color: 'white', border: '1px solid rgba(255,255,255,.3)', display: 'flex', alignItems: 'center', gap: 6 }} onClick={signOut}><LogOut size={14} />Sign Out</button>
        </div>
      </div>

      {message && <div className={`alert alert-${messageType}`}><AlertIcon size={16} />{message}</div>}

      <div className="auth-tabs" style={{ marginBottom: 24 }}>
        <button className={`auth-tab ${tab === 'submit' ? 'active' : ''}`} onClick={() => setTab('submit')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><PenLine size={15} />Submit Feedback</button>
        <button className={`auth-tab ${tab === 'feedback' ? 'active' : ''}`} onClick={() => setTab('feedback')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}><MessageSquare size={15} />My Feedback</button>
      </div>

      {tab === 'submit' && <div className="card">
        <div className="card-header"><span className="card-title">Submit Trip Feedback</span><span style={{ fontSize: 13, color: 'var(--text-muted)' }}>One entry per route per trip date</span></div>
        <div className="card-body">
          <form onSubmit={submitFeedback}>
            <div className="field"><label>Transport Route</label>
              <select required value={route} onChange={e => setRoute(e.target.value)}>
                <option value="">Choose a route…</option>
                {routes.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div className="field"><label>Trip Date</label><input type="date" value={tripDate} onChange={e => setTripDate(e.target.value)} required /></div>
            <div className="field"><label>Rating</label>
              <div className="stars-input">
                {[1,2,3,4,5].map(n => <button type="button" key={n} className={`star-btn ${n <= rating ? 'active' : ''}`} onClick={() => setRating(n)}>★</button>)}
              </div>
            </div>
            <div className="field"><label>Comment</label><textarea value={comment} onChange={e => setComment(e.target.value)} placeholder="Describe your trip experience…" maxLength={1000} /></div>
            <button className="btn btn-primary" disabled={busy || !route}>{busy ? 'Submitting…' : <><CheckCircle size={16} />Submit Feedback</>}</button>
          </form>
        </div>
      </div>}

      {tab === 'feedback' && <div className="card">
        <div className="card-header"><span className="card-title">My Feedback ({feedback.length})</span></div>
        <div className="card-body">
          {feedback.length === 0
            ? <div className="empty-state"><MessageSquare size={40} color="var(--text-muted)" /><h3>No feedback yet</h3><p>Submit your first trip feedback above.</p></div>
            : feedback.map(f => (
              <div className="feedback-item" key={f.id}>
                <div className="feedback-item-header">
                  <span className="feedback-route"><MapPin size={14} style={{ display: 'inline', marginRight: 4 }} />{f.route_name}</span>
                  <span className="stars-display">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</span>
                </div>
                <p className="feedback-comment">{f.comment || 'No comment provided.'}</p>
                <div className="feedback-meta"><span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} />{f.trip_date}</span></div>
              </div>
            ))}
        </div>
      </div>}

      <footer style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: 12, marginTop: 40, paddingBottom: 20 }}>
        Public Transport Feedback Portal · Django REST API · Supabase · Next.js
      </footer>
    </div>
  );
}
