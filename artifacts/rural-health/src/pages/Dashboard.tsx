import * as React from "react"
import { useGetDashboardSummary, useGetPatientTrends, useGetMedicineConsumption } from "@workspace/api-client-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts'
import { Users, BedDouble, AlertTriangle, Pill, Activity, UserRound, ArrowRight } from "lucide-react"
import { Link } from "wouter"
import { Badge } from "@/components/ui/badge"

function StatCard({ title, value, icon: Icon, description, trend, isLoading, isCritical }: any) {
  return (
    <Card className={isCritical ? "border-destructive/50" : ""}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">
          {title}
        </CardTitle>
        <Icon className={`h-4 w-4 ${isCritical ? "text-destructive" : "text-muted-foreground"}`} />
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-2xl font-bold font-mono tracking-tight">{value}</div>
        )}
        <p className="text-xs text-muted-foreground mt-1">
          {description}
        </p>
      </CardContent>
    </Card>
  )
}

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary()
  const { data: trends, isLoading: isLoadingTrends } = useGetPatientTrends()
  const { data: medicines, isLoading: isLoadingMeds } = useGetMedicineConsumption()

  const formattedTrends = trends?.map(t => ({
    ...t,
    date: new Date(t.date).toLocaleDateString('en-US', { weekday: 'short' })
  }))

  const occupancyRate = summary ? (summary.occupiedBeds / summary.totalBeds) * 100 : 0;
  const isHighOccupancy = occupancyRate > 85;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Patients Today"
          value={summary?.patientsToday || 0}
          icon={Users}
          description={`${summary?.opdToday || 0} OPD / ${summary?.ipdToday || 0} IPD`}
          isLoading={isLoadingSummary}
        />
        <StatCard
          title="Bed Occupancy"
          value={`${summary?.occupiedBeds || 0} / ${summary?.totalBeds || 0}`}
          icon={BedDouble}
          description={`${occupancyRate.toFixed(1)}% occupied`}
          isLoading={isLoadingSummary}
          isCritical={isHighOccupancy}
        />
        <StatCard
          title="Staff On Duty"
          value={`${summary?.staffOnDuty || 0} / ${summary?.totalStaff || 0}`}
          icon={UserRound}
          description="Active across all shifts"
          isLoading={isLoadingSummary}
        />
        <StatCard
          title="Active Alerts"
          value={summary?.activeAlertsCount || 0}
          icon={AlertTriangle}
          description={`${summary?.lowStockCount || 0} low stock / ${summary?.expiringMedicinesCount || 0} expiring`}
          isLoading={isLoadingSummary}
          isCritical={(summary?.activeAlertsCount || 0) > 0}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Patient Footfall</CardTitle>
              <p className="text-sm text-muted-foreground">Last 7 days trends</p>
            </div>
            <Link href="/patients" className="text-sm flex items-center text-primary hover:underline">
              View Register <ArrowRight className="h-4 w-4 ml-1" />
            </Link>
          </CardHeader>
          <CardContent className="pl-0 h-[300px]">
            {isLoadingTrends ? (
              <div className="h-full flex items-center justify-center">
                <Skeleton className="h-[250px] w-full mx-6" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={formattedTrends} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))", fontFamily: "var(--font-mono)" }} />
                  <Tooltip 
                    cursor={{ fill: 'hsl(var(--muted))' }}
                    contentStyle={{ borderRadius: '8px', border: '1px solid hsl(var(--border))', boxShadow: 'var(--shadow-md)' }}
                  />
                  <Bar dataKey="opd" name="OPD" stackId="a" fill="hsl(var(--primary))" radius={[0, 0, 4, 4]} />
                  <Bar dataKey="ipd" name="IPD" stackId="a" fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Top Medicines Consumed</CardTitle>
            <p className="text-sm text-muted-foreground">By volume issued recently</p>
          </CardHeader>
          <CardContent>
            {isLoadingMeds ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : (
              <div className="space-y-4">
                {medicines?.map((med, i) => (
                  <div key={i} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/10 p-2 rounded-md text-primary">
                        <Pill className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{med.medicineName}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold font-mono">{med.totalIssued}</p>
                      <p className="text-xs text-muted-foreground">{med.unit}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-6 pt-4 border-t border-border">
              <Link href="/medicines" className="text-sm flex items-center justify-center text-muted-foreground hover:text-foreground">
                Manage Inventory <ArrowRight className="h-4 w-4 ml-1" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
