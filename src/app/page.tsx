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