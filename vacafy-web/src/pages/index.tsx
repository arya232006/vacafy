import React from 'react';
import { Typography, Card, Button } from '../components';
import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
          <Typography variant="h2" className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Vacafy</Typography>
          <div className="space-x-2">
            <Link to="/trips"><Button variant="ghost" size="sm">✈️ My Trips</Button></Link>
            <Link to="/booking"><Button variant="ghost" size="sm">🎫 Flights</Button></Link>
            <Link to="/hotels"><Button variant="ghost" size="sm">🏨 Hotels</Button></Link>
            <Link to="/auth"><Button size="sm">Login</Button></Link>
          </div>
        </div>
      </nav>
      <main className="max-w-6xl mx-auto px-4 py-10">
        <Typography variant="h1" className="mb-6">Welcome to Vacafy</Typography>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card variant="elevated">
            <Typography variant="h3">Plan</Typography>
            <Typography variant="caption">Create and manage your trips</Typography>
          </Card>
          <Card variant="ai">
            <Typography variant="h3">AI Assist</Typography>
            <Typography variant="caption">Get smart recommendations</Typography>
            <div className="mt-4">
              <Link to="/ai"><Button size="sm">Open AI Assist</Button></Link>
            </div>
          </Card>
          <Card variant="attraction">
            <Typography variant="h3">Explore</Typography>
            <Typography variant="caption">Find flights and hotels</Typography>
            <div className="mt-4 flex gap-2">
              <Link to="/booking"><Button size="sm">Flights</Button></Link>
              <Link to="/hotels"><Button variant="ghost" size="sm">Hotels</Button></Link>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
