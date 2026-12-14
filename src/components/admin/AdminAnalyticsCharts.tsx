"use client";

import React from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import { formatBDT } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  pending: "#D9A13B",
  processing: "#C49A58",
  shipped: "#75452D",
  delivered: "#2E6F4E",
  cancelled: "#B5332A",
};

export function AdminAnalyticsCharts({
  salesSeries,
  orderStatusBreakdown,
  totalOrders,
  retailRevenue,
  wholesaleRevenue,
}: {
  salesSeries: { date: string; retail: number; wholesale: number; total: number }[];
  orderStatusBreakdown: { status: string; count: number }[];
  totalOrders: number;
  retailRevenue: number;
  wholesaleRevenue: number;
}) {
  const pieData = orderStatusBreakdown.filter((d) => d.count > 0);
  const channelData = [
    { name: "Retail", revenue: retailRevenue },
    { name: "Wholesale", revenue: wholesaleRevenue },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Sales Overview Area Chart matching Reference 02 */}
      <div className="lg:col-span-7 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-bold text-[#4A281B]">
            Sales Overview
          </h3>
          <span className="text-xs text-[#806B5A]">Last 7 Days (BDT)</span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={salesSeries}>
              <defs>
                <linearGradient id="cocoaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#C49A58" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#C49A58" stopOpacity={0.04} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8D8BE" />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#806B5A" }} />
              <YAxis tick={{ fontSize: 11, fill: "#806B5A" }} />
              <Tooltip
                formatter={(val) => formatBDT(Number(val || 0))}
                contentStyle={{
                  backgroundColor: "#FFF9F2",
                  borderColor: "#E8D8BE",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="total"
                stroke="#75452D"
                strokeWidth={2.5}
                fill="url(#cocoaFill)"
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Order Status Donut matching Reference 02 */}
      <div className="lg:col-span-5 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 shadow-xs space-y-4">
        <h3 className="font-display text-xl font-bold text-[#4A281B]">
          Order Status
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-4">
          <div className="relative h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData.length > 0 ? pieData : [{ status: "none", count: 1 }]}
                  dataKey="count"
                  nameKey="status"
                  innerRadius={52}
                  outerRadius={76}
                  paddingAngle={3}
                  isAnimationActive={false}
                >
                  {(pieData.length > 0 ? pieData : [{ status: "pending", count: 1 }]).map(
                    (entry, idx) => (
                      <Cell
                        key={idx}
                        fill={STATUS_COLORS[entry.status] || "#C49A58"}
                      />
                    )
                  )}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-bold text-[#4A281B]">
                {totalOrders}
              </span>
              <span className="text-[11px] text-[#806B5A]">Orders</span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            {orderStatusBreakdown.map((st) => (
              <div
                key={st.status}
                className="flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2 capitalize text-[#322219]">
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{
                      backgroundColor: STATUS_COLORS[st.status] || "#C49A58",
                    }}
                  />
                  {st.status}
                </span>
                <span className="font-bold text-[#4A281B]">({st.count})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Retail vs Wholesale Channel Revenue */}
      <div className="lg:col-span-12 rounded-2xl bg-[#FFF9F2] border border-[#E8D8BE] p-5 shadow-xs space-y-3">
        <h3 className="font-display text-xl font-bold text-[#4A281B]">
          Retail vs Wholesale Revenue
        </h3>
        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={channelData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#E8D8BE" />
              <XAxis type="number" tick={{ fontSize: 11, fill: "#806B5A" }} />
              <YAxis
                type="category"
                dataKey="name"
                tick={{ fontSize: 12, fill: "#322219", fontWeight: 600 }}
                width={90}
              />
              <Tooltip formatter={(val) => formatBDT(Number(val || 0))} />
              <Bar dataKey="revenue" fill="#4A281B" radius={[0, 8, 8, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
