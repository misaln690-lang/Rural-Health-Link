import * as React from "react"
import { useState } from "react"
import { useGetBeds, useGetBedOccupancySummary, useUpdateBed, getGetBedsQueryKey, getGetBedOccupancySummaryQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { BedDouble, UserRound, AlertCircle, Wrench, CheckCircle2, ChevronRight } from "lucide-react"

function BedTile({ bed, onClick }: any) {
  let statusColor = "";
  let Icon = BedDouble;

  switch (bed.status) {
    case 'available':
      statusColor = "bg-success/10 border-success/20 text-success hover:bg-success/20";
      Icon = CheckCircle2;
      break;
    case 'occupied':
      statusColor = "bg-destructive/10 border-destructive/20 text-destructive hover:bg-destructive/20";
      Icon = UserRound;
      break;
    case 'reserved':
      statusColor = "bg-warning/10 border-warning/20 text-warning-foreground hover:bg-warning/20";
      break;
    case 'maintenance':
      statusColor = "bg-muted border-muted-foreground/20 text-muted-foreground hover:bg-muted/80";
      Icon = Wrench;
      break;
  }

  return (
    <div 
      onClick={() => onClick(bed)}
      className={`relative p-4 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-2 h-32 ${statusColor}`}
    >
      <Icon className="h-8 w-8 opacity-80" />
      <div className="text-center">
        <div className="font-bold text-lg">{bed.bedNumber}</div>
        {bed.patientName && (
          <div className="text-xs font-medium truncate max-w-[100px] mt-1">
            {bed.patientName}
          </div>
        )}
      </div>
      <div className="absolute top-2 right-2 flex items-center justify-center w-5 h-5 rounded-full bg-background/50 backdrop-blur-sm shadow-sm">
        <ChevronRight className="h-3 w-3 opacity-50" />
      </div>
    </div>
  )
}

export default function Beds() {
  const [wardFilter, setWardFilter] = useState<string>("")
  const queryClient = useQueryClient()

  const { data: summary, isLoading: isLoadingSummary } = useGetBedOccupancySummary()
  const { data: beds, isLoading: isLoadingBeds } = useGetBeds(
    { ward: wardFilter || undefined },
    { query: { queryKey: getGetBedsQueryKey({ ward: wardFilter || undefined }) } }
  )

  const updateBed = useUpdateBed()

  const handleBedClick = (bed: any) => {
    // In a real app, this would open a dialog to assign a patient or change status
    // For now, we'll just toggle available/maintenance for demonstration
    if (bed.status === 'available' || bed.status === 'maintenance') {
      const newStatus = bed.status === 'available' ? 'maintenance' : 'available';
      updateBed.mutate(
        { id: bed.id, data: { status: newStatus } },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getGetBedsQueryKey() });
            queryClient.invalidateQueries({ queryKey: getGetBedOccupancySummaryQueryKey() });
          }
        }
      )
    }
  }

  const wards = Array.from(new Set(beds?.map(b => b.ward) || []))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Bed Management</h2>
          <p className="text-muted-foreground">Monitor occupancy and manage ward allocations.</p>
        </div>
      </div>

      {isLoadingSummary ? (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-4">
              <p className="text-sm font-medium text-muted-foreground">Total Beds</p>
              <div className="text-2xl font-bold mt-1">{summary.total}</div>
            </CardContent>
          </Card>
          <Card className="bg-success/5 border-success/20">
            <CardContent className="p-4">
              <p className="text-sm font-medium text-success">Available</p>
              <div className="text-2xl font-bold mt-1 text-success">{summary.available}</div>
            </CardContent>
          </Card>
          <Card className="bg-destructive/5 border-destructive/20">
            <CardContent className="p-4">
              <p className="text-sm font-medium text-destructive">Occupied</p>
              <div className="text-2xl font-bold mt-1 text-destructive">{summary.occupied}</div>
            </CardContent>
          </Card>
          <Card className="bg-warning/5 border-warning/20">
            <CardContent className="p-4">
              <p className="text-sm font-medium text-warning-foreground">Reserved</p>
              <div className="text-2xl font-bold mt-1 text-warning-foreground">{summary.reserved}</div>
            </CardContent>
          </Card>
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <p className="text-sm font-medium text-muted-foreground">Maintenance</p>
              <div className="text-2xl font-bold mt-1 text-muted-foreground">{summary.maintenance}</div>
            </CardContent>
          </Card>
        </div>
      ) : null}

      <div className="flex items-center gap-4">
        <div className="w-64">
          <Select 
            value={wardFilter} 
            onChange={(e) => setWardFilter(e.target.value)}
          >
            <option value="">All Wards</option>
            {wards.map(ward => (
              <option key={ward} value={ward}>{ward}</option>
            ))}
          </Select>
        </div>
        <div className="flex gap-4 text-sm text-muted-foreground ml-auto">
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-success"></div> Available</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-destructive"></div> Occupied</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-warning"></div> Reserved</div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-muted-foreground"></div> Maintenance</div>
        </div>
      </div>

      <div className="space-y-8">
        {isLoadingBeds ? (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[1,2,3,4,5,6,7,8].map(i => <Skeleton key={i} className="h-32 w-full rounded-xl" />)}
          </div>
        ) : (
          wards.filter(w => !wardFilter || w === wardFilter).map(ward => {
            const wardBeds = beds?.filter(b => b.ward === ward) || [];
            
            return (
              <div key={ward} className="space-y-4">
                <div className="flex items-center justify-between border-b pb-2">
                  <h3 className="text-lg font-semibold">{ward}</h3>
                  <Badge variant="outline">{wardBeds.length} Beds</Badge>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4">
                  {wardBeds.map(bed => (
                    <BedTile key={bed.id} bed={bed} onClick={handleBedClick} />
                  ))}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
