"use client"

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"

const data = [
  { month: "Jan", revenue: 45000, expenses: 12000 },
  { month: "Feb", revenue: 52000, expenses: 14000 },
  { month: "Mar", revenue: 48000, expenses: 13000 },
  { month: "Apr", revenue: 61000, expenses: 15000 },
  { month: "May", revenue: 55000, expenses: 14000 },
  { month: "Jun", revenue: 67000, expenses: 16000 },
]

export default function SalesReportChart() {
  return (
    <div className="bg-card border border-border rounded-xl p-6">
      <h3 className="font-bold text-lg mb-4">Revenue vs Expenses</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
          <XAxis dataKey="month" stroke="var(--color-muted-foreground)" />
          <YAxis stroke="var(--color-muted-foreground)" />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--color-card)",
              border: "1px solid var(--color-border)",
              borderRadius: "8px",
            }}
          />
          <Legend />
          <Bar dataKey="revenue" fill="var(--color-primary)" radius={[8, 8, 0, 0]} />
          <Bar dataKey="expenses" fill="var(--color-destructive)" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
