export default function OrdersLoading() {
  return (
    <div className="max-w-5xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl animate-pulse">
      <div className="h-10 w-48 rounded-md bg-surface-tint" />
      <div className="mt-gutter-xl flex flex-col gap-gutter-lg">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="rounded-lg bg-surface-card p-gutter-lg shadow-soft">
            <div className="h-6 w-64 rounded-md bg-surface-tint" />
            <div className="mt-gutter-md h-4 w-full rounded-md bg-surface-tint" />
            <div className="mt-gutter-sm h-4 w-2/3 rounded-md bg-surface-tint" />
          </div>
        ))}
      </div>
    </div>
  );
}
