"use client";

import * as React from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  buildRadarData,
  type RadarMetricKey,
  type RadarSeriesInput,
} from "@/lib/player-metrics";

interface PlayerRadarChartProps {
  series: RadarSeriesInput[];
  metricLabels: Record<RadarMetricKey, string>;
  emptyMessage: string;
  height?: number;
}

interface CustomTooltipPayloadItem {
  dataKey?: string | number;
  name?: string;
  value?: number;
  color?: string;
  payload?: Record<string, string | number | boolean>;
}

interface CustomRadarTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}

function CustomRadarTooltip({
  active,
  payload,
  label,
}: CustomRadarTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg dark:border-border dark:bg-secondary/95 dark:shadow-xl dark:backdrop-blur-xs">
      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => {
          const dataKey = String(entry.dataKey ?? "");
          const isMissing = Boolean(entry.payload?.[`${dataKey}__missing`]);
          return (
            <div
              key={dataKey}
              className="flex items-center justify-between gap-4"
            >
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span
                  className="inline-block size-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}
              </span>
              <span className="font-mono font-semibold tabular-nums text-foreground">
                {isMissing ? "—" : `${entry.value ?? 0}`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function PlayerRadarChart({
  series,
  metricLabels,
  emptyMessage,
  height = 360,
}: PlayerRadarChartProps) {
  const hasAnyData = React.useMemo(
    () =>
      series.some(
        (item) =>
          item.percentiles !== null &&
          item.percentiles !== undefined &&
          Object.keys(item.percentiles).length > 0
      ),
    [series]
  );

  const data = React.useMemo(
    () => buildRadarData(series, metricLabels),
    [series, metricLabels]
  );

  if (!hasAnyData) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-dashed border-border bg-secondary/40 px-4 text-center text-sm text-muted-foreground"
        style={{ height }}
      >
        {emptyMessage}
      </div>
    );
  }

  return (
    <div dir="ltr" className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <RadarChart cx="50%" cy="50%" outerRadius="72%" data={data}>
          <PolarGrid stroke="var(--border-elevated)" strokeDasharray="3 3" />
          <PolarAngleAxis
            dataKey="axisLabel"
            tick={{
              fill: "var(--text-secondary)",
              fontSize: 11,
              fontWeight: 500,
            }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tickCount={5}
            tick={{
              fill: "var(--text-muted)",
              fontSize: 10,
            }}
            axisLine={false}
          />
          {series.map((player) => (
            <Radar
              key={player.id}
              name={player.name}
              dataKey={player.id}
              stroke={player.color}
              fill={player.color}
              fillOpacity={series.length === 1 ? 0.24 : 0.14}
              strokeWidth={2}
              dot={{ r: 3, fill: player.color, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          ))}
          <Tooltip content={<CustomRadarTooltip />} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
