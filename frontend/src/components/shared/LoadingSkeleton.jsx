export function CardSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm animate-pulse">
      <div className="flex justify-between">
        <div className="space-y-2 flex-1">
          <div className="h-3 bg-slate-200 rounded w-24" />
          <div className="h-7 bg-slate-200 rounded w-32 mt-2" />
          <div className="h-3 bg-slate-200 rounded w-20" />
        </div>
        <div className="w-10 h-10 bg-slate-200 rounded-xl" />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="animate-pulse">
      <div className="h-10 bg-slate-200 rounded-xl mb-3" />
      {[...Array(rows)].map((_, i) => (
        <div key={i} className="flex gap-4 mb-2">
          {[...Array(cols)].map((_, j) => (
            <div key={j} className={`h-8 bg-slate-200 rounded flex-1 ${j === 0 ? 'flex-2' : ''}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="h-5 bg-slate-200 rounded w-40 mb-4" />
      <div className="flex items-end gap-3 h-48">
        {[60,80,50,90,70,85,65].map((h, i) => (
          <div key={i} className="flex-1 bg-slate-200 rounded-t" style={{ height: `${h}%` }} />
        ))}
      </div>
    </div>
  );
}
