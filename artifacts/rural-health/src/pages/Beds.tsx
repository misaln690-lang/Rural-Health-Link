import * as React from "react"
import { useState } from "react"
import {
  useGetBeds, useGetBedOccupancySummary, useUpdateBed, useCreateBed,
  getGetBedsQueryKey, getGetBedOccupancySummaryQueryKey
} from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import {
  BedDouble, UserRound, AlertCircle, Wrench, CheckCircle2,
  Plus, LogIn, LogOut, CalendarClock
} from "lucide-react"
import { useForm } from "react-hook-form"
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"

// ─── Types ────────────────────────────────────────────────────────────────────
type Bed = {
  id: number; bedNumber: string; ward: string;
  status: "available" | "occupied" | "reserved" | "maintenance"
  patientName?: string | null; notes?: string | null
}

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_CFG = {
  available:   { tile: "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100", dot: "bg-emerald-500",  icon: CheckCircle2,  label: "Available"   },
  occupied:    { tile: "bg-red-50   border-red-200   text-red-700   hover:bg-red-100",   dot: "bg-red-500",     icon: UserRound,     label: "Occupied"    },
  reserved:    { tile: "bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100", dot: "bg-amber-500",   icon: CalendarClock, label: "Reserved"    },
  maintenance: { tile: "bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200", dot: "bg-slate-400",  icon: Wrench,        label: "Maintenance" },
}

// ─── Bed Tile ─────────────────────────────────────────────────────────────────
function BedTile({ bed, onClick }: { bed: Bed; onClick: (b: Bed) => void }) {
  const cfg = STATUS_CFG[bed.status]
  const Icon = cfg.icon
  return (
    <button
      onClick={() => onClick(bed)}
      className={`relative w-full p-3 rounded-xl border-2 transition-all cursor-pointer flex flex-col items-center justify-center gap-1.5 h-28 ${cfg.tile} focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1`}
    >
      <Icon className="h-7 w-7 opacity-70" />
      <div className="text-center">
        <div className="font-bold text-base leading-tight">{bed.bedNumber}</div>
        {bed.patientName ? (
          <div className="text-[10px] font-medium truncate max-w-[90px] mt-0.5 opacity-80">{bed.patientName}</div>
        ) : (
          <div className="text-[10px] opacity-50 mt-0.5">{cfg.label}</div>
        )}
      </div>
    </button>
  )
}

// ─── Bed Detail Dialog ────────────────────────────────────────────────────────
function BedDialog({ bed, open, onClose }: { bed: Bed | null; open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const updateBed = useUpdateBed()
  const [patientName, setPatientName] = useState("")

  React.useEffect(() => { if (!open) setPatientName("") }, [open])

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: getGetBedsQueryKey() })
    queryClient.invalidateQueries({ queryKey: getGetBedOccupancySummaryQueryKey() })
    onClose()
  }

  function patch(data: object) {
    if (!bed) return
    updateBed.mutate({ id: bed.id, data: data as any }, { onSuccess: invalidate })
  }

  if (!bed) return null
  const cfg = STATUS_CFG[bed.status]
  const Icon = cfg.icon
  const busy = updateBed.isPending

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BedDouble className="h-5 w-5 text-primary" />
            Bed {bed.bedNumber}
            <Badge variant="outline" className="ml-auto font-normal">{bed.ward}</Badge>
          </DialogTitle>
        </DialogHeader>

        {/* Status indicator */}
        <div className={`rounded-lg px-4 py-3 border-2 flex items-center gap-3 ${cfg.tile}`}>
          <Icon className="h-6 w-6 shrink-0" />
          <div>
            <div className="font-semibold">{cfg.label}</div>
            {bed.patientName && (
              <div className="text-sm opacity-80">Patient: <span className="font-medium">{bed.patientName}</span></div>
            )}
            {bed.notes && <div className="text-xs opacity-60 mt-0.5">{bed.notes}</div>}
          </div>
        </div>

        {/* Actions based on status */}
        <div className="space-y-3">

          {/* AVAILABLE → admit / reserve / maintenance */}
          {bed.status === "available" && (
            <>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Admit a Patient</p>
                <div className="flex gap-2">
                  <Input
                    placeholder="Patient full name"
                    value={patientName}
                    onChange={e => setPatientName(e.target.value)}
                  />
                  <Button
                    disabled={!patientName.trim() || busy}
                    onClick={() => patch({ status: "occupied", patientName: patientName.trim() })}
                  >
                    <LogIn className="h-4 w-4 mr-1" /> Admit
                  </Button>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" disabled={busy}
                  onClick={() => patch({ status: "reserved", patientName: null })}>
                  <CalendarClock className="h-4 w-4 mr-1.5" /> Reserve
                </Button>
                <Button variant="outline" className="flex-1 text-muted-foreground" disabled={busy}
                  onClick={() => patch({ status: "maintenance", patientName: null })}>
                  <Wrench className="h-4 w-4 mr-1.5" /> Maintenance
                </Button>
              </div>
            </>
          )}

          {/* OCCUPIED → discharge */}
          {bed.status === "occupied" && (
            <Button variant="destructive" className="w-full" disabled={busy}
              onClick={() => patch({ status: "available", patientName: null })}>
              <LogOut className="h-4 w-4 mr-1.5" />
              Discharge Patient &amp; Free Bed
            </Button>
          )}

          {/* RESERVED → admit or release */}
          {bed.status === "reserved" && (
            <>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Admit Reserved Patient</p>
                <div className="flex gap-2">
                  <Input
                    placeholder="Patient full name"
                    value={patientName}
                    onChange={e => setPatientName(e.target.value)}
                  />
                  <Button
                    disabled={!patientName.trim() || busy}
                    onClick={() => patch({ status: "occupied", patientName: patientName.trim() })}>
                    <LogIn className="h-4 w-4 mr-1" /> Admit
                  </Button>
                </div>
              </div>
              <Button variant="outline" className="w-full" disabled={busy}
                onClick={() => patch({ status: "available", patientName: null })}>
                <CheckCircle2 className="h-4 w-4 mr-1.5" /> Cancel Reservation → Mark Available
              </Button>
            </>
          )}

          {/* MAINTENANCE → mark available */}
          {bed.status === "maintenance" && (
            <Button className="w-full" disabled={busy}
              onClick={() => patch({ status: "available", patientName: null })}>
              <CheckCircle2 className="h-4 w-4 mr-1.5" /> Mark as Available
            </Button>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={onClose}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Add Bed Dialog ───────────────────────────────────────────────────────────
const addBedSchema = z.object({
  bedNumber: z.string().min(1, "Required"),
  ward: z.string().min(1, "Required"),
  notes: z.string().optional(),
})

function AddBedDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const createBed = useCreateBed()
  const form = useForm<z.infer<typeof addBedSchema>>({
    resolver: zodResolver(addBedSchema),
    defaultValues: { bedNumber: "", ward: "General", notes: "" }
  })

  function onSubmit(v: z.infer<typeof addBedSchema>) {
    createBed.mutate({ data: v }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetBedsQueryKey() })
        queryClient.invalidateQueries({ queryKey: getGetBedOccupancySummaryQueryKey() })
        form.reset()
        onClose()
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-primary" /> Add New Bed
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <FormField control={form.control} name="bedNumber" render={({ field }) => (
                <FormItem>
                  <FormLabel>Bed Number <span className="text-destructive">*</span></FormLabel>
                  <FormControl><Input placeholder="e.g. G-06" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="ward" render={({ field }) => (
                <FormItem>
                  <FormLabel>Ward <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Select {...field}>
                      <option value="General">General</option>
                      <option value="Maternity">Maternity</option>
                      <option value="Paediatric">Paediatric</option>
                      <option value="Emergency">Emergency</option>
                      <option value="ICU">ICU</option>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>
            <FormField control={form.control} name="notes" render={({ field }) => (
              <FormItem>
                <FormLabel>Notes (optional)</FormLabel>
                <FormControl><Input placeholder="e.g. Oxygen point, corner bed…" {...field} /></FormControl>
              </FormItem>
            )} />
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={createBed.isPending}>
                {createBed.isPending ? "Adding…" : "Add Bed"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function Beds() {
  const [wardFilter, setWardFilter] = useState("")
  const [statusFilter, setStatusFilter] = useState("")
  const [selectedBed, setSelectedBed] = useState<Bed | null>(null)
  const [addOpen, setAddOpen] = useState(false)

  const { data: summary, isLoading: isLoadingSummary } = useGetBedOccupancySummary()
  const { data: beds, isLoading: isLoadingBeds } = useGetBeds(
    { ward: wardFilter || undefined, status: statusFilter as any || undefined },
    { query: { queryKey: getGetBedsQueryKey({ ward: wardFilter || undefined, status: statusFilter as any || undefined }) } }
  )

  const allBeds = useGetBeds({}, { query: { queryKey: getGetBedsQueryKey() } }).data ?? []
  const wards = Array.from(new Set(allBeds.map(b => b.ward)))

  // beds grouped by ward (for grid layout)
  const grouped: Record<string, typeof beds> = {}
  for (const b of beds ?? []) {
    if (!grouped[b.ward]) grouped[b.ward] = []
    grouped[b.ward]!.push(b)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Bed Management</h2>
          <p className="text-muted-foreground">Admit, discharge, and monitor ward occupancy in real time.</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Bed
        </Button>
      </div>

      {/* KPI strip */}
      {isLoadingSummary ? (
        <div className="grid grid-cols-5 gap-3">
          {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Total Beds",   val: summary.total,          sub: `${summary.occupancyRate}% occupied`, cls: "border-primary/20 bg-primary/5",   vc: "text-primary" },
            { label: "Available",    val: summary.available,      sub: "Ready to admit",   cls: "border-emerald-200 bg-emerald-50", vc: "text-emerald-700" },
            { label: "Occupied",     val: summary.occupied,       sub: "Patients admitted", cls: "border-red-200 bg-red-50",         vc: "text-red-700" },
            { label: "Reserved",     val: summary.reserved,       sub: "Pending admission", cls: "border-amber-200 bg-amber-50",     vc: "text-amber-700" },
            { label: "Maintenance",  val: summary.maintenance,    sub: "Out of service",   cls: "border-slate-200 bg-slate-100",    vc: "text-slate-600" },
          ].map(({ label, val, sub, cls, vc }) => (
            <Card key={label} className={`border ${cls}`}>
              <CardContent className="p-4">
                <p className={`text-xs font-semibold uppercase tracking-wider ${vc} opacity-70`}>{label}</p>
                <div className={`text-3xl font-bold mt-1 ${vc}`}>{val}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{sub}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}

      {/* Ward-by-ward summary bar */}
      {summary?.byWard && summary.byWard.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {summary.byWard.map(w => (
            <button
              key={w.ward}
              onClick={() => setWardFilter(wardFilter === w.ward ? "" : w.ward)}
              className={`text-left p-3 rounded-lg border transition-all hover:border-primary/40 ${wardFilter === w.ward ? "border-primary bg-primary/5" : "border-border"}`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold">{w.ward} Ward</span>
                <span className="text-xs text-muted-foreground">{w.total} beds</span>
              </div>
              <div className="flex gap-1 h-2 rounded-full overflow-hidden bg-muted">
                {w.occupied > 0    && <div className="bg-red-400"    style={{ width: `${(w.occupied    / w.total) * 100}%` }} />}
                {w.reserved > 0   && <div className="bg-amber-400"  style={{ width: `${(w.reserved   / w.total) * 100}%` }} />}
                {w.maintenance > 0 && <div className="bg-slate-400"  style={{ width: `${(w.maintenance / w.total) * 100}%` }} />}
                {w.available > 0   && <div className="bg-emerald-400" style={{ width: `${(w.available  / w.total) * 100}%` }} />}
              </div>
              <div className="flex gap-2 mt-1.5 text-[10px] text-muted-foreground">
                <span className="text-emerald-600">{w.available} free</span>
                <span className="text-red-600">{w.occupied} in use</span>
                {w.reserved > 0 && <span className="text-amber-600">{w.reserved} rsv</span>}
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex gap-1.5">
          {["", "available", "occupied", "reserved", "maintenance"].map(s => (
            <Button
              key={s || "all"}
              size="sm"
              variant={statusFilter === s ? "secondary" : "outline"}
              onClick={() => setStatusFilter(s)}
            >
              {s ? (
                <><span className={`w-2 h-2 rounded-full mr-1.5 ${STATUS_CFG[s as keyof typeof STATUS_CFG]?.dot}`} />{STATUS_CFG[s as keyof typeof STATUS_CFG]?.label}</>
              ) : "All"}
            </Button>
          ))}
        </div>
        {wardFilter && (
          <Button size="sm" variant="outline" onClick={() => setWardFilter("")} className="ml-auto text-muted-foreground">
            Clear ward filter ×
          </Button>
        )}
        <p className="text-xs text-muted-foreground ml-auto">Click a bed to manage it</p>
      </div>

      {/* Bed grid */}
      <div className="space-y-8">
        {isLoadingBeds ? (
          <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-3">
            {Array.from({ length: 13 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        ) : Object.keys(grouped).length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-muted-foreground gap-2">
            <AlertCircle className="h-8 w-8 opacity-40" />
            <p>No beds match current filters.</p>
          </div>
        ) : (
          Object.entries(grouped).map(([ward, wardBeds]) => (
            <div key={ward} className="space-y-3">
              <div className="flex items-center gap-3 border-b pb-2">
                <h3 className="text-base font-semibold">{ward} Ward</h3>
                <div className="flex gap-2 text-xs text-muted-foreground">
                  <span className="text-emerald-600 font-medium">{wardBeds!.filter(b => b.status === "available").length} free</span>
                  <span>·</span>
                  <span className="text-red-600 font-medium">{wardBeds!.filter(b => b.status === "occupied").length} occupied</span>
                </div>
                <Badge variant="outline" className="ml-auto">{wardBeds!.length} beds</Badge>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-7 gap-3">
                {wardBeds!.map(bed => (
                  <BedTile key={bed.id} bed={bed as Bed} onClick={b => setSelectedBed(b)} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Dialogs */}
      <BedDialog bed={selectedBed} open={!!selectedBed} onClose={() => setSelectedBed(null)} />
      <AddBedDialog open={addOpen} onClose={() => setAddOpen(false)} />
    </div>
  )
}
