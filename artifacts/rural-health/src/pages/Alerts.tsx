import * as React from "react"
import { useGetAlerts, useDismissAlert, getGetAlertsQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { AlertTriangle, Bell, Box, BedDouble, UserRound, Info, CheckCircle2, AlertCircle } from "lucide-react"
import { formatDate } from "@/lib/utils"

function AlertIcon({ type, severity }: { type: string, severity: string }) {
  const iconProps = { className: "h-5 w-5" };
  
  if (severity === 'critical') return <AlertCircle {...iconProps} className="h-6 w-6 text-destructive" />;
  
  switch (type) {
    case 'low_stock':
    case 'expiry':
      return <Box {...iconProps} />;
    case 'bed_capacity':
      return <BedDouble {...iconProps} />;
    case 'staff_shortage':
      return <UserRound {...iconProps} />;
    default:
      return <Info {...iconProps} />;
  }
}

export default function Alerts() {
  const [statusFilter, setStatusFilter] = React.useState<"active" | "dismissed">("active")
  
  const queryClient = useQueryClient()
  
  const { data: alerts, isLoading } = useGetAlerts({
    status: statusFilter
  }, {
    query: {
      queryKey: getGetAlertsQueryKey({ status: statusFilter }),
      refetchInterval: 10000 // Poll every 10s for active alerts
    }
  })

  const dismissAlert = useDismissAlert()

  const handleDismiss = (id: number) => {
    dismissAlert.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAlertsQueryKey() })
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() })
      }
    })
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Alerts Center</h2>
          <p className="text-muted-foreground">System-generated warnings requiring attention.</p>
        </div>
        <div className="flex bg-muted p-1 rounded-md">
          <Button 
            variant={statusFilter === "active" ? "default" : "ghost"} 
            size="sm"
            onClick={() => setStatusFilter("active")}
            className="w-24"
          >
            Active
          </Button>
          <Button 
            variant={statusFilter === "dismissed" ? "default" : "ghost"} 
            size="sm"
            onClick={() => setStatusFilter("dismissed")}
            className="w-24"
          >
            History
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : alerts?.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center text-muted-foreground">
            <Bell className="h-12 w-12 mb-4 opacity-20" />
            <p className="text-lg font-medium text-foreground">All clear</p>
            <p className="text-sm">No {statusFilter} alerts found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {alerts?.map((alert) => {
            const isCritical = alert.severity === 'critical';
            const isWarning = alert.severity === 'warning';
            
            let cardStyle = "";
            let iconBg = "";
            
            if (isCritical) {
              cardStyle = "border-destructive/50 bg-destructive/5";
              iconBg = "bg-destructive/10 text-destructive";
            } else if (isWarning) {
              cardStyle = "border-warning/50 bg-warning/5";
              iconBg = "bg-warning/10 text-warning-foreground";
            } else {
              cardStyle = "border-primary/20 bg-primary/5";
              iconBg = "bg-primary/10 text-primary";
            }

            if (alert.status === 'dismissed') {
              cardStyle = "opacity-75 bg-muted/30 border-muted";
              iconBg = "bg-muted text-muted-foreground";
            }

            return (
              <Card key={alert.id} className={`transition-all ${cardStyle}`}>
                <CardContent className="p-4 flex gap-4">
                  <div className={`h-12 w-12 rounded-full shrink-0 flex items-center justify-center ${iconBg}`}>
                    <AlertIcon type={alert.type} severity={alert.severity} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className="font-semibold text-base leading-tight">
                          {alert.title}
                        </h4>
                        <p className="text-sm mt-1 mb-2 opacity-90">{alert.message}</p>
                      </div>
                      <div className="text-xs text-muted-foreground whitespace-nowrap">
                        {formatDate(alert.createdAt)}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex gap-2">
                        {isCritical && alert.status === 'active' && (
                          <Badge variant="destructive" className="uppercase tracking-widest text-[10px]">Critical</Badge>
                        )}
                        <Badge variant="outline" className="capitalize text-xs">
                          {alert.type.replace('_', ' ')}
                        </Badge>
                      </div>
                      
                      {alert.status === 'active' ? (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 hover:bg-black/5 dark:hover:bg-white/10 -mr-2"
                          onClick={() => handleDismiss(alert.id)}
                          disabled={dismissAlert.isPending}
                        >
                          <CheckCircle2 className="h-4 w-4 mr-2" />
                          Dismiss
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground flex items-center">
                          Dismissed {formatDate(alert.dismissedAt)}
                        </span>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
