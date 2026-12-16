'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '../../../lib/api';

type Route = { id: number; name: string; created_at: string };
type Feedback = { id: number; rating: number; comment: string; trip_date: string; user_id: string };

export default function RouteDetail() {
  const { id } = useParams<{ id: string }>();
  const [route, setRoute] = useState<Route | null>(null);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api(`routes/${id}/`),
      api(`feedback/?route=${id}`),
    ]).then(([r, f]) => {
      setRoute(r);
      setFeedback(f.results || f);
    }).catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  const avg = feedback.length
    ? (feedback.reduce((s, f) => s + f.rating, 0) / feedback.length).toFixed(1)
    : null;

  if (loading) return <main className="wrap"><p className="muted">Loading…</p></main>;
  if (error) return <main className="wrap"><p className="notice">{error}</p></main>;
  if (!route) return <main className="wrap"><p className="muted">Route not found.</p></main>;

  return (
    <main className="wrap">
      <p style={{ marginBottom: 8 }}><a href="/">← Back</a></p>
      <section className="panel">
        <div className="row">
          <h2>{route.name}</h2>
          {avg && <span className="rating">{avg} ★</span>}
        </div>
        <p className="muted small">Added: {new Date(route.created_at).toLocaleDateString()}</p>
        {avg && <p className="muted small">{feedback.length} review{feedback.length !== 1 ? 's' : ''} · Average: {avg} / 5</p>}
      </section>

      <section className="panel">
        <h2>Passenger Feedback</h2>
        {feedback.length === 0
          ? <p className="muted">No feedback for this route yet.</p>
          : <div className="items">{feedback.map(f => (
            <article className="item" key={f.id}>
              <div className="row">
                <span className="rating">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</span>
                <small className="muted">Trip date: {f.trip_date}</small>
              </div>
              <p>{f.comment || 'No comment provided.'}</p>
            </article>
          ))}</div>
        }
      </section>
    </main>
  );
}
