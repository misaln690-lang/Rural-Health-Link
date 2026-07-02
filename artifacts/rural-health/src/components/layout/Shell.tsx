import * as React from "react"
import { Sidebar } from "./Sidebar"
import { Bell } from "lucide-react"
import { Link } from "wouter"
import { useGetDashboardSummary } from "@workspace/api-client-react"
import { cn } from "@/lib/utils"

export function Shell({ children }: { children: React.ReactNode }) {
  const { data: summary } = useGetDashboardSummary()
  
  const alertsCount = summary?.activeAlertsCount || 0;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 shrink-0 items-center justify-between border-b bg-card px-6">
          <h1 className="text-lg font-semibold tracking-tight text-foreground">
            {/* Contextual title could go here, but for now we'll just have breadcrumbs or empty */}
            Operations Center
          </h1>
          <div className="flex items-center gap-4">
            <Link href="/alerts" className="relative p-2 text-muted-foreground hover:text-foreground transition-colors rounded-full hover:bg-accent">
              <Bell className="h-5 w-5" />
              {alertsCount > 0 && (
                <span className={cn(
                  "absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground",
                  alertsCount > 0 && "animate-pulse"
                )}>
                  {alertsCount > 9 ? '9+' : alertsCount}
                </span>
              )}
            </Link>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto bg-background p-6">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
