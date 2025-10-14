import React, { useEffect, useState } from 'react';
import { Button, Card, Typography } from '../components';
import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function TripsPage() {
  const { token } = useAuth();
  const [trips, setTrips] = useState<any[]>([]);
  const [destination, setDestination] = useState('');
  const [startDate, setStart] = useState('');
  const [endDate, setEnd] = useState('');
  const [activities, setActs] = useState('');
  const [loading, setLoading] = useState(false);

  const load = () => {
    if (!token) { setTrips([]); return; }
    setLoading(true);
    apiFetch('/trips/').then(setTrips).catch(()=>setTrips([])).finally(()=>setLoading(false));
  };
  // Do not pass a promise-returning function directly to useEffect; call it inside.
  useEffect(() => { load(); }, []);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = JSON.stringify({ destination, startDate, endDate, activities: activities.split(',').map(s=>s.trim()).filter(Boolean) });
    await apiFetch('/trips/', { method: 'POST', body });
    setDestination(''); setStart(''); setEnd(''); setActs('');
    load();
  };

  if (!token) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <Typography variant="h1" className="mb-4">My Trips</Typography>
        <Card variant="elevated">
          <div className="text-gray-700">Please sign in to view and create trips.</div>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 animate-fade">
      <Typography variant="h1" className="mb-6">My Trips</Typography>
      <Card variant="elevated" className="animate-scale">
        <form onSubmit={create} className="grid grid-cols-1 md:grid-cols-5 gap-3">
          <input className="px-3 py-2 border rounded" placeholder="Destination" value={destination} onChange={(e)=>setDestination(e.target.value)} />
          <input type="date" className="px-3 py-2 border rounded" value={startDate} onChange={(e)=>setStart(e.target.value)} />
          <input type="date" className="px-3 py-2 border rounded" value={endDate} onChange={(e)=>setEnd(e.target.value)} />
          <input className="px-3 py-2 border rounded" placeholder="Activities (comma)" value={activities} onChange={(e)=>setActs(e.target.value)} />
          <Button type="submit">Add Trip</Button>
        </form>
      </Card>
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          [1,2].map(i => (
            <div key={i} className="border rounded p-4 animate-pulse bg-white/60 h-28" />
          ))
        ) : trips.length ? (
          trips.map((t, idx) => (
            <Card key={t.id || t._id} variant="attraction" className="animate-fade-up interactive-card" style={{ animationDelay: `${idx*60}ms` }}>
              <Typography variant="h4" className="mb-1">{t.destination}</Typography>
              <Typography variant="caption" className="text-gray-500">{t.startDate} — {t.endDate}</Typography>
              {Array.isArray(t.activities) && !!t.activities.length && (
                <Typography variant="caption">Activities: {t.activities.join(', ')}</Typography>
              )}
            </Card>
          ))
        ) : (
          <div className="col-span-full text-center text-gray-600">No trips yet — add your first trip above.</div>
        )}
      </div>
    </div>
  );
}
