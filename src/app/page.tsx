// src/app/page.tsx
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getCurrentUser } from '@/lib/api-client';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // Check if user is logged in
    getCurrentUser()
      .then((user) => {
        // Redirect to appropriate dashboard based on role
        if (user.role === 'ADMIN') {
          router.push('/admin');
        } else if (user.role === 'PROVIDER') {
          router.push('/provider');
        } else {
          router.push('/patient');
        }
      })
      .catch(() => {
        // Not logged in, redirect to login
        router.push('/login');
      });
  }, [router]);

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
      <div>Loading...</div>
    </div>
  );
}



export default function Home() {
  return (
    <div className="p-10">
      <h1 className="text-3xl font-bold">TrustBridge Health</h1>
      <p className="mt-4">Backend is running.</p>
      <div className="flex gap-4 mt-6">
        <a href="/admin/users" className="text-blue-600 hover:underline">Admin Users</a>
        <a href="/api/admin/ping" className="text-blue-600 hover:underline">API Health</a>
      </div>
    </div>
  );
}