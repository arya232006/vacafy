import React from 'react';
import { isRouteErrorResponse, useRouteError, Link } from 'react-router-dom';

export default function RouteError() {
  const error = useRouteError();
  let title = 'Unexpected Application Error';
  let message = 'Something went wrong.';
  if (isRouteErrorResponse(error)) {
    title = `${error.status} ${error.statusText}`;
    message = (error.data as any)?.message || message;
  } else if (error instanceof Error) {
    message = error.message;
  }
  return (
    <div className="min-h-screen p-6 bg-gray-50">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-xl font-semibold mb-2">{title}</h1>
        <pre className="p-3 bg-white border rounded text-sm whitespace-pre-wrap">{message}</pre>
        <div className="mt-4">
          <Link to="/" className="text-blue-600 hover:underline">Go Home</Link>
        </div>
      </div>
    </div>
  );
}
