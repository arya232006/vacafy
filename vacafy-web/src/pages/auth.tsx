// src/pages/auth.tsx
import React, { useState } from 'react';
import { Typography, Button, Card } from '../components';
import { Link, useNavigate } from 'react-router-dom';

import { apiFetch } from '../lib/api';
import { useAuth } from '../lib/auth';

export default function AuthPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);

  const handleSubmit = async (e: any) => {
    e.preventDefault();
    
    if (!username.trim() || !password.trim()) {
      console.log('Please enter both username and password');
      return;
    }

    setLoading(true);
    
    try {
      if (isSignUp) {
        await apiFetch('/users/register', { method: 'POST', body: JSON.stringify({ username, email, password }) });
        setIsSignUp(false);
        setPassword('');
        alert('Registration successful. Please sign in.');
      } else {
        const data = await apiFetch('/users/login', { method: 'POST', body: JSON.stringify({ username, password }) });
        if (data?.access_token) login(data.access_token);
        navigate('/');
      }
    } catch (error) {
      console.error('Auth error:', error);
      console.log(isSignUp ? 'Sign up failed' : 'Sign in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Card variant="elevated" className="backdrop-blur-sm bg-white/80">
          <div className="text-center mb-8">
            <Typography variant="h1" className="mb-2 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Vacafy
            </Typography>
            <Typography variant="body" className="text-gray-600">
              {isSignUp ? 'Create your account' : 'Welcome back'}
            </Typography>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-700 mb-1">
                Username
              </label>
              <input
                id="username"
                value={username}
                onChange={(e: any) => setUsername(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="Enter your username"
                required
              />
            </div>

            {isSignUp && (
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e: any) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                  placeholder="Enter your email"
                  required={isSignUp}
                />
              </div>
            )}

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e: any) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors"
                placeholder="Enter your password"
                required
              />
            </div>

            <Button
              type="submit"
              loading={loading}
              className="w-full"
              variant="primary"
            >
              {isSignUp ? 'Sign Up' : 'Sign In'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-blue-600 hover:text-blue-500 text-sm font-medium"
            >
              {isSignUp 
                ? 'Already have an account? Sign in' 
                : "Don't have an account? Sign up"}
            </button>
            <div className="mt-2 text-sm">
              <Link to="/" className="text-gray-600 hover:text-gray-800">Back to Home</Link>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}