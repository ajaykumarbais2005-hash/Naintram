export default function ShopLoading() {
  return (
    <div className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl animate-pulse">
      <div className="h-10 w-48 rounded-md bg-surface-tint" />
      <div className="mt-gutter-md h-5 w-72 rounded-md bg-surface-tint" />
      <div className="mt-gutter-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="rounded-lg bg-surface-card p-gutter-md shadow-soft">
            <div className="h-60 rounded-md bg-surface-tint" />
            <div className="mt-gutter-md h-5 w-3/4 rounded-md bg-surface-tint" />
            <div className="mt-gutter-sm h-4 w-full rounded-md bg-surface-tint" />
            <div className="mt-gutter-lg h-9 w-28 rounded-full bg-surface-tint" />
          </div>
        ))}
      </div>
    </div>
  );
}
