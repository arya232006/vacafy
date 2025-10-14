import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';

function NavLink({ to, children }:{ to:string; children:React.ReactNode }){
  const loc = useLocation();
  const active = loc.pathname === to;
  return (
    <Link to={to} className={`px-3 py-2 rounded ${active ? 'bg-gray-200 text-gray-900' : 'text-gray-700 hover:bg-gray-100'}`}>
      {children}
    </Link>
  );
}

export default function Navbar(){
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <nav className="bg-white border-b sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-bold text-lg bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Vacafy</Link>
        <div className="flex items-center gap-1">
          <NavLink to="/trips">Trips</NavLink>
          <NavLink to="/booking">Flights</NavLink>
          <NavLink to="/hotels">Hotels</NavLink>
          <NavLink to="/ai">AI</NavLink>
        </div>
        <div className="flex items-center gap-2">
          {token ? (
            <button className="px-3 py-2 rounded border hover:bg-gray-50" onClick={()=>{ logout(); navigate('/auth'); }}>Logout</button>
          ) : (
            <Link to="/auth" className="px-3 py-2 rounded bg-gray-900 text-white">Login</Link>
          )}
        </div>
      </div>
    </nav>
  );
}
