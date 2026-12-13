export default function ProductLoading() {
  return (
    <div className="max-w-7xl mx-auto px-gutter-md md:px-gutter-xl py-section animate-pulse">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-xl">
        <div className="h-[500px] rounded-lg bg-surface-tint" />
        <div className="flex flex-col gap-gutter-md">
          <div className="h-5 w-32 rounded-md bg-surface-tint" />
          <div className="h-12 w-3/4 rounded-md bg-surface-tint" />
          <div className="h-6 w-28 rounded-md bg-surface-tint" />
          <div className="h-32 w-full rounded-md bg-surface-tint" />
          <div className="h-12 w-48 rounded-full bg-surface-tint" />
        </div>
      </div>
    </div>
  );
}
