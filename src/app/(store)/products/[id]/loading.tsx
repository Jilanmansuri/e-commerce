export default function ProductDetailLoading() {
  return (
    <div className="space-y-8">
      <div className="h-8 w-40 rounded-lg bg-slate-200 dark:bg-slate-800 animate-pulse" />
      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 p-8 md:grid-cols-12">
        <div className="md:col-span-5 aspect-square rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        <div className="md:col-span-7 space-y-4">
          <div className="h-6 w-28 rounded-full bg-slate-100 dark:bg-slate-800 animate-pulse" />
          <div className="h-10 w-3/4 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          <div className="h-8 w-32 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          <div className="h-24 w-full rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
          <div className="h-12 w-full rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse" />
        </div>
      </div>
    </div>
  );
}
