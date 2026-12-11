"use client";

import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface RecentLesson {
  created_at: string;
  duration_seconds: number;
}

export function StudentActivityChart({
  lessons,
  asOf,
}: {
  lessons: RecentLesson[];
  asOf: string;
}) {
  const [range, setRange] = useState<7 | 30>(7);
  const chartData = useMemo(() => {
    const today = new Date(asOf);
    today.setUTCHours(0, 0, 0, 0);
    const data =
      range === 7
        ? Array.from({ length: 7 }, (_, index) => {
            const date = new Date(today);
            date.setUTCDate(today.getUTCDate() - (6 - index));
            return {
              label: new Intl.DateTimeFormat("en", {
                weekday: "short",
                timeZone: "UTC",
              }).format(date),
              minutes: 0,
            };
          })
        : ["4w+", "3w ago", "2w ago", "Last week", "This week"].map(
            (label) => ({ label, minutes: 0 })
          );

    for (const lesson of lessons) {
      const lessonDate = new Date(lesson.created_at);
      if (Number.isNaN(lessonDate.getTime())) continue;
      lessonDate.setUTCHours(0, 0, 0, 0);
      const daysAgo = Math.floor(
        (today.getTime() - lessonDate.getTime()) / (24 * 60 * 60 * 1000)
      );
      if (daysAgo < 0 || daysAgo >= range) continue;

      const index =
        range === 7 ? 6 - daysAgo : 4 - Math.floor(daysAgo / 7);
      const point = data[index];
      if (point) point.minutes += Math.ceil(lesson.duration_seconds / 60);
    }

    return data;
  }, [asOf, lessons, range]);
  const hasActivity = chartData.some((point) => point.minutes > 0);

  return (
    <Card className="soft-surface">
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Learning activity</CardTitle>
          <CardDescription className="mt-1">
            Minutes from your recent lessons
          </CardDescription>
        </div>
        <div className="soft-well flex shrink-0 rounded-full p-1" aria-label="Activity timeframe">
          {([7, 30] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setRange(days)}
              aria-pressed={range === days}
              className={`soft-focus rounded-full px-3 py-1.5 text-[11px] font-medium transition-colors duration-250 ${
                range === days
                  ? "soft-surface text-[#12131A]"
                  : "text-[#747986] hover:text-[#12131A]"
              }`}
            >
              {days} days
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="pt-1">
        {hasActivity ? null : (
          <p className="mb-2 text-xs text-[#8A909E]">
            Complete a lesson to see your activity here.
          </p>
        )}
        <div className="h-52 w-full" role="img" aria-label={`Learning minutes over the last ${range} days`}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#E6E8EC" strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#8A909E", fontSize: 10 }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#8A909E", fontSize: 10 }}
                domain={[0, "dataMax || 1"]}
              />
              <Tooltip
                cursor={{ fill: "#F7F8FA" }}
                formatter={(value) => [`${value} min`, "Learning"]}
                contentStyle={{
                  border: "1px solid #E6E8EC",
                  borderRadius: 12,
                  fontSize: 12,
                }}
              />
              <Bar dataKey="minutes" fill="#2563EB" radius={[5, 5, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
