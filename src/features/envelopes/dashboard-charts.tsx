"use client";

import { useId } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { OverviewMetrics } from "./dashboard-service";

const formatter = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const dateLabel = (day: string) => formatter.format(new Date(day));

export default function DashboardCharts({ metrics }: { metrics: OverviewMetrics }) {
  const gradientId = useId();
  const interval = metrics.days.length > 180 ? 30 : metrics.days.length > 45 ? 7 : 1;
  const points: OverviewMetrics["days"] = [];
  metrics.days.forEach((day, index) => {
    const entry = points[Math.floor(index / interval)];
    if (entry) {
      entry.created += day.created;
      entry.sent += day.sent;
      entry.completed += day.completed;
    } else points.push({ ...day });
  });
  return <div className="min-w-0">
    {metrics.total === 0 ? <p className="grid min-h-52 place-items-center p-4 text-center text-sm text-muted-foreground">No envelopes were created during this period.</p> : <>
      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{[["Created", "var(--chart-created)"], ["Sent", "var(--chart-sent)"], ["Completed", "var(--chart-completed)"]].map(([label, color]) => <span key={label} className="flex items-center gap-1.5"><i className="size-2 rounded-full" style={{ backgroundColor: color }} />{label}</span>)}</div>
      <div className="h-56 min-w-0 sm:h-64" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" minWidth={0} initialDimension={{ width: 320, height: 224 }}>
          <AreaChart accessibilityLayer={false} data={points} margin={{ top: 5, right: 8, bottom: 3, left: -12 }}>
            <defs><linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--chart-created)" stopOpacity={0.24} /><stop offset="100%" stopColor="var(--chart-created)" stopOpacity={0.02} /></linearGradient></defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
            <XAxis dataKey="day" axisLine={false} tickLine={false} tickFormatter={dateLabel} minTickGap={25} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} />
            <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} width={43} />
            <Tooltip labelFormatter={(label) => typeof label === "string" ? dateLabel(label) : ""} contentStyle={{ background: "var(--card)", borderColor: "var(--border)", borderRadius: 10 }} />
            <Area name="Created" type="monotone" dataKey="created" stroke="var(--chart-created)" strokeWidth={2} fill={`url(#${gradientId})`} isAnimationActive={false} />
            <Area name="Sent" type="monotone" dataKey="sent" stroke="var(--chart-sent)" strokeWidth={2} fill="none" isAnimationActive={false} />
            <Area name="Completed" type="monotone" dataKey="completed" stroke="var(--chart-completed)" strokeWidth={2} fill="none" isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <details className="mt-2 rounded-lg border px-3 py-2 text-xs">
        <summary className="cursor-pointer font-medium">View activity as a table</summary>
        <div className="mt-2 max-h-48 overflow-auto">
          <table className="w-full text-right"><thead><tr><th scope="col" className="text-left">{interval === 1 ? "Date" : "Period starts"}</th><th scope="col">Created</th><th scope="col">Sent</th><th scope="col">Completed</th></tr></thead>
          <tbody>{points.map((point) => <tr key={point.day} className="border-t"><th scope="row" className="py-1 text-left font-normal">{dateLabel(point.day)}</th><td>{point.created}</td><td>{point.sent}</td><td>{point.completed}</td></tr>)}</tbody></table>
        </div>
      </details>
    </>}
  </div>;
}

