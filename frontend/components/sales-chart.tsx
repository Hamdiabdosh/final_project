"use client"

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

const data = [
  { date: "Mon", sales: 4000 },
  { date: "Tue", sales: 3000 },
  { date: "Wed", sales: 2000 },
  { date: "Thu", sales: 2780 },
  { date: "Fri", sales: 1890 },
  { date: "Sat", sales: 2390 },
  { date: "Sun", sales: 3490 },
]

export default function SalesChart() {
  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <h3 className="font-bold text-lg mb-4">Weekly Sales</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis dataKey="date" stroke="var(--color-muted-foreground)" />
          <YAxis stroke="var(--color-muted-foreground)" />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--color-card)",
              border: "1px solid var(--color-border)",
              borderRadius: "8px",
            }}
          />
          <Line
            type="monotone"
            dataKey="sales"
            stroke="var(--color-primary)"
            strokeWidth={2}
            dot={{ fill: "var(--color-primary)" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
