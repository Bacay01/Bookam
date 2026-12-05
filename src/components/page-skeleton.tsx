export default function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 px-6 pt-6 md:px-8 md:pt-20">
      <div className="h-56 animate-pulse rounded-2xl bg-sand" />
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-sand" />
      <div className="h-20 animate-pulse rounded-2xl bg-sand" />
      <div className="h-20 animate-pulse rounded-2xl bg-sand" />
    </div>
  );
}
