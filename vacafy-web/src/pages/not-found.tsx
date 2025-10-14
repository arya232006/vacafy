import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-sky-50 via-purple-50 to-pink-50">
      <div className="max-w-md w-full bg-white border rounded-lg p-6 shadow-sm text-center">
        <h1 className="text-2xl font-semibold mb-2">Page not found</h1>
        <p className="text-sm text-gray-600 mb-4">The page you’re looking for doesn’t exist.</p>
        <Link to="/" className="inline-block px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">Go Home</Link>
      </div>
    </div>
  );
}
