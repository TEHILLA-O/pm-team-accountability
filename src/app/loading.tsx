export default function Loading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <p className="sr-only">Loading the studio.</p>
      <div className="h-16 max-w-md rounded-card bg-card shadow-card" />
      <div className="grid grid-cols-2 gap-3">
        <div className="h-24 rounded-card bg-card shadow-card" />
        <div className="h-24 rounded-card bg-card shadow-card" />
      </div>
      <div className="h-64 rounded-card bg-card shadow-card" />
    </div>
  );
}
