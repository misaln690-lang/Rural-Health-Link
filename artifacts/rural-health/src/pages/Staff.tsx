import * as React from "react"
import { useState } from "react"
import {
  useGetStaff, useUpdateStaffMember, useCreateStaffMember, useGetStaffDutySummary,
  getGetStaffQueryKey, getGetStaffDutySummaryQueryKey
} from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select } from "@/components/ui/select"
import {
  Plus, UserRound, Phone, Stethoscope, BriefcaseMedical, Search,
  CheckCircle2, Clock, PlaneTakeoff, Pencil, GraduationCap, Mail
} from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

// ─── Types ────────────────────────────────────────────────────────────────────
type StaffMember = {
  id: number; name: string; role: string; department: string
  phone: string; email?: string | null; shift: string
  status: "on_duty" | "off_duty" | "on_leave"
  qualifications?: string | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const ROLE_CFG: Record<string, { label: string; cls: string }> = {
  doctor:           { label: "Doctor",     cls: "bg-blue-500 hover:bg-blue-600 text-white" },
  nurse:            { label: "Nurse",      cls: "bg-emerald-500 hover:bg-emerald-600 text-white" },
  pharmacist:       { label: "Pharmacist", cls: "bg-purple-500 hover:bg-purple-600 text-white" },
  administrator:    { label: "Admin",      cls: "bg-amber-500 hover:bg-amber-600 text-white" },
  healthcare_worker:{ label: "Worker",     cls: "bg-teal-500 hover:bg-teal-600 text-white" },
}

const STATUS_CFG = {
  on_duty:  { label: "On Duty",  dot: "bg-emerald-500", cls: "text-emerald-700 bg-emerald-50 border-emerald-200",  Icon: CheckCircle2  },
  off_duty: { label: "Off Duty", dot: "bg-slate-400",   cls: "text-slate-600 bg-slate-50 border-slate-200",         Icon: Clock         },
  on_leave: { label: "On Leave", dot: "bg-amber-500",   cls: "text-amber-700 bg-amber-50 border-amber-200",         Icon: PlaneTakeoff  },
}

const SHIFT_LABELS: Record<string, string> = {
  morning:   "Morning (08:00–16:00)",
  afternoon: "Afternoon (16:00–00:00)",
  night:     "Night (00:00–08:00)",
}

function RoleBadge({ role }: { role: string }) {
  const cfg = ROLE_CFG[role]
  return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${cfg?.cls ?? "bg-muted text-muted-foreground"}`}>{cfg?.label ?? role}</span>
}

// ─── Edit / Status Dialog ────────────────────────────────────────────────────
const editSchema = z.object({
  name:       z.string().min(1, "Required"),
  department: z.string().min(1, "Required"),
  phone:      z.string().min(1, "Required"),
  email:      z.string().email().optional().or(z.literal("")),
  shift:      z.enum(["morning", "afternoon", "night"] as const),
  status:     z.enum(["on_duty", "off_duty", "on_leave"] as const),
  qualifications: z.string().optional(),
})

function EditStaffDialog({ member, open, onClose }: { member: StaffMember | null; open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const updateStaff = useUpdateStaffMember()

  const form = useForm<z.infer<typeof editSchema>>({
    resolver: zodResolver(editSchema),
    values: member ? {
      name: member.name,
      department: member.department,
      phone: member.phone,
      email: member.email ?? "",
      shift: member.shift as any,
      status: member.status,
      qualifications: member.qualifications ?? "",
    } : undefined,
  })

  function onSubmit(v: z.infer<typeof editSchema>) {
    if (!member) return
    updateStaff.mutate({ id: member.id, data: v as any }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStaffQueryKey() })
        queryClient.invalidateQueries({ queryKey: getGetStaffDutySummaryQueryKey() })
        onClose()
      }
    })
  }

  if (!member) return null

  const statusVal = form.watch("status")
  const statusCfg = STATUS_CFG[statusVal]

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader className="shrink-0 pb-3 border-b">
          <DialogTitle className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${ROLE_CFG[member.role]?.cls ?? "bg-muted"}`}>
              {member.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
            </div>
            <div>
              <div>{member.name}</div>
              <div className="text-xs font-normal text-muted-foreground">{ROLE_CFG[member.role]?.label} · {member.department}</div>
            </div>
          </DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 overflow-y-auto space-y-5 py-4 pr-1">

              {/* Duty Status */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Duty Status</p>
                <FormField control={form.control} name="status" render={({ field }) => (
                  <FormItem>
                    <div className="flex gap-2">
                      {(["on_duty", "off_duty", "on_leave"] as const).map(s => {
                        const cfg = STATUS_CFG[s]
                        const active = field.value === s
                        return (
                          <button key={s} type="button"
                            onClick={() => field.onChange(s)}
                            className={`flex-1 flex flex-col items-center gap-1 py-2.5 px-2 rounded-lg border-2 transition-all text-xs font-medium ${active ? `${cfg.cls} border-current` : "border-border bg-background text-muted-foreground hover:border-muted-foreground/40"}`}
                          >
                            <cfg.Icon className="h-4 w-4" />
                            {cfg.label}
                          </button>
                        )
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {/* Shift */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Shift Assignment</p>
                <FormField control={form.control} name="shift" render={({ field }) => (
                  <FormItem>
                    <div className="flex gap-2">
                      {(["morning", "afternoon", "night"] as const).map(s => (
                        <button key={s} type="button"
                          onClick={() => field.onChange(s)}
                          className={`flex-1 py-2 px-3 rounded-lg border-2 text-xs font-medium transition-all capitalize ${field.value === s ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground hover:border-muted-foreground/40"}`}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{SHIFT_LABELS[form.watch("shift")]}</p>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              {/* Contact */}
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Contact & Department</p>
                <div className="space-y-3">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-3">
                    <FormField control={form.control} name="department" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email (optional)</FormLabel>
                      <FormControl><Input type="email" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="qualifications" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Qualifications</FormLabel>
                      <FormControl><Input placeholder="e.g. MBBS, MD, GNM…" {...field} /></FormControl>
                    </FormItem>
                  )} />
                </div>
              </div>

            </div>

            <DialogFooter className="shrink-0 pt-4 border-t mt-2">
              <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={updateStaff.isPending} className="min-w-[100px]">
                {updateStaff.isPending ? "Saving…" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Add Staff Dialog ─────────────────────────────────────────────────────────
const addSchema = z.object({
  name:           z.string().min(1, "Name is required"),
  role:           z.enum(["doctor", "nurse", "pharmacist", "administrator", "healthcare_worker"] as const),
  department:     z.string().min(1, "Department is required"),
  phone:          z.string().min(1, "Phone is required"),
  email:          z.string().email().optional().or(z.literal("")),
  shift:          z.enum(["morning", "afternoon", "night"] as const),
  qualifications: z.string().optional(),
})

function AddStaffDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const queryClient = useQueryClient()
  const createStaff = useCreateStaffMember()
  const form = useForm<z.infer<typeof addSchema>>({
    resolver: zodResolver(addSchema),
    defaultValues: { name: "", role: "nurse", department: "", phone: "", email: "", shift: "morning", qualifications: "" }
  })

  function onSubmit(v: z.infer<typeof addSchema>) {
    createStaff.mutate({ data: v }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStaffQueryKey() })
        queryClient.invalidateQueries({ queryKey: getGetStaffDutySummaryQueryKey() })
        form.reset()
        onClose()
      }
    })
  }

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] flex flex-col">
        <DialogHeader className="shrink-0 pb-3 border-b">
          <DialogTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5 text-primary" /> Add Staff Member
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0">
            <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
              <FormField control={form.control} name="name" render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name <span className="text-destructive">*</span></FormLabel>
                  <FormControl><Input placeholder="Dr. / Nurse / Mr. / Ms.…" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <div className="grid grid-cols-2 gap-3">
                <FormField control={form.control} name="role" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Role <span className="text-destructive">*</span></FormLabel>
                    <FormControl>
                      <Select {...field}>
                        <option value="doctor">Doctor</option>
                        <option value="nurse">Nurse</option>
                        <option value="pharmacist">Pharmacist</option>
                        <option value="administrator">Administrator</option>
                        <option value="healthcare_worker">Healthcare Worker</option>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="department" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department <span className="text-destructive">*</span></FormLabel>
                    <FormControl><Input placeholder="e.g. OPD Ward" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone <span className="text-destructive">*</span></FormLabel>
                    <FormControl><Input placeholder="+91-" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="shift" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Shift</FormLabel>
                    <FormControl>
                      <Select {...field}>
                        <option value="morning">Morning</option>
                        <option value="afternoon">Afternoon</option>
                        <option value="night">Night</option>
                      </Select>
                    </FormControl>
                  </FormItem>
                )} />
              </div>
              <FormField control={form.control} name="email" render={({ field }) => (
                <FormItem>
                  <FormLabel>Email (optional)</FormLabel>
                  <FormControl><Input type="email" placeholder="name@phc.in" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="qualifications" render={({ field }) => (
                <FormItem>
                  <FormLabel>Qualifications</FormLabel>
                  <FormControl><Input placeholder="e.g. MBBS, MD General Medicine" {...field} /></FormControl>
                </FormItem>
              )} />
            </div>
            <DialogFooter className="shrink-0 pt-4 border-t mt-2">
              <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
              <Button type="submit" disabled={createStaff.isPending} className="min-w-[120px]">
                {createStaff.isPending ? "Adding…" : "Add to Roster"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

// ─── Quick Status Toggle ──────────────────────────────────────────────────────
function QuickStatusToggle({ member }: { member: StaffMember }) {
  const queryClient = useQueryClient()
  const updateStaff = useUpdateStaffMember()

  function setStatus(s: "on_duty" | "off_duty" | "on_leave") {
    if (s === member.status) return
    updateStaff.mutate({ id: member.id, data: { status: s } as any }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetStaffQueryKey() })
        queryClient.invalidateQueries({ queryKey: getGetStaffDutySummaryQueryKey() })
      }
    })
  }

  return (
    <div className="flex gap-1">
      {(["on_duty", "off_duty", "on_leave"] as const).map(s => {
        const cfg = STATUS_CFG[s]
        const active = member.status === s
        return (
          <button key={s} onClick={() => setStatus(s)}
            title={cfg.label}
            className={`w-6 h-6 rounded-full border-2 transition-all ${active ? `${cfg.dot} border-transparent shadow-sm` : "bg-background border-border hover:border-muted-foreground/50"}`}
          />
        )
      })}
    </div>
  )
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Staff() {
  const [roleFilter, setRoleFilter] = useState("")
  const [search, setSearch] = useState("")
  const [addOpen, setAddOpen] = useState(false)
  const [editMember, setEditMember] = useState<StaffMember | null>(null)

  const { data: staff, isLoading } = useGetStaff(
    { role: roleFilter || undefined },
    { query: { queryKey: getGetStaffQueryKey({ role: roleFilter || undefined }) } }
  )
  const { data: summary } = useGetStaffDutySummary()

  const filtered = staff?.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.department.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Staff Roster</h2>
          <p className="text-muted-foreground">Manage personnel, duty status, and shift assignments.</p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Staff
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary shrink-0">
              <UserRound className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Staff</p>
              <p className="text-2xl font-bold">{(summary?.totalOnDuty ?? 0) + (summary?.totalOffDuty ?? 0) + (summary?.totalOnLeave ?? 0)}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-emerald-200 bg-emerald-50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-emerald-700/70">On Duty</p>
              <p className="text-2xl font-bold text-emerald-700">{summary?.totalOnDuty ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-200 bg-slate-50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 shrink-0">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-600/70">Off Duty</p>
              <p className="text-2xl font-bold text-slate-600">{summary?.totalOffDuty ?? 0}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-amber-200 flex items-center justify-center text-amber-700 shrink-0">
              <PlaneTakeoff className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-amber-700/70">On Leave</p>
              <p className="text-2xl font-bold text-amber-700">{summary?.totalOnLeave ?? 0}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Role breakdown mini-row */}
      {summary?.byRole.filter(r => r.onDuty + r.offDuty + r.onLeave > 0).map(r => (
        <span key={r.role} />  // replaced below in table header area
      ))}

      {/* Table card */}
      <Card>
        <CardHeader className="py-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            {/* Role filter pills */}
            <div className="flex gap-1.5 flex-wrap">
              {[
                { val: "",                 label: "All Roles" },
                { val: "doctor",           label: "Doctors" },
                { val: "nurse",            label: "Nurses" },
                { val: "pharmacist",       label: "Pharmacists" },
                { val: "healthcare_worker",label: "Workers" },
              ].map(({ val, label }) => (
                <Button key={val || "all"} size="sm"
                  variant={roleFilter === val ? "secondary" : "outline"}
                  onClick={() => setRoleFilter(val)}>
                  {label}
                  {val && summary ? (
                    <span className="ml-1.5 text-xs opacity-60">
                      {summary.byRole.find(r => r.role === val)?.onDuty ?? 0} on
                    </span>
                  ) : null}
                </Button>
              ))}
            </div>
            {/* Search */}
            <div className="relative sm:ml-auto">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search name or dept…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 w-48"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Shift</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Quick Toggle</TableHead>
                  <TableHead className="w-8" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {!filtered?.length ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      No staff members found.
                    </TableCell>
                  </TableRow>
                ) : filtered.map(member => {
                  const scfg = STATUS_CFG[member.status]
                  return (
                    <TableRow key={member.id} className="group">
                      <TableCell>
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${ROLE_CFG[member.role]?.cls ?? "bg-muted"}`}>
                            {member.name.split(" ").map(n => n[0]).join("").slice(0, 2)}
                          </div>
                          <div>
                            <div className="font-medium text-sm">{member.name}</div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Phone className="h-3 w-3" /> {member.phone}
                              {member.email && <><Mail className="h-3 w-3 ml-1" />{member.email}</>}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell><RoleBadge role={member.role} /></TableCell>
                      <TableCell>
                        <div className="text-sm">{member.department}</div>
                        {member.qualifications && (
                          <div className="flex items-center text-xs text-muted-foreground mt-0.5 gap-1">
                            <GraduationCap className="h-3 w-3 shrink-0" />
                            <span className="truncate max-w-[120px]">{member.qualifications}</span>
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <span className="capitalize text-sm">{member.shift}</span>
                        <div className="text-xs text-muted-foreground">{
                          member.shift === "morning" ? "08:00–16:00" :
                          member.shift === "afternoon" ? "16:00–00:00" : "00:00–08:00"
                        }</div>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${scfg.cls}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${scfg.dot}`} />
                          {scfg.label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-center">
                          <QuickStatusToggle member={member as StaffMember} />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => setEditMember(member as StaffMember)}
                          title="Edit staff member"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Legend for quick toggle */}
      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span>Quick toggle dots:</span>
        {(["on_duty", "off_duty", "on_leave"] as const).map(s => (
          <span key={s} className="flex items-center gap-1.5">
            <span className={`w-3 h-3 rounded-full ${STATUS_CFG[s].dot}`} />
            {STATUS_CFG[s].label}
          </span>
        ))}
        <span className="ml-2">· Click <Pencil className="inline h-3 w-3" /> to edit full profile</span>
      </div>

      {/* Dialogs */}
      <AddStaffDialog open={addOpen} onClose={() => setAddOpen(false)} />
      <EditStaffDialog member={editMember} open={!!editMember} onClose={() => setEditMember(null)} />
    </div>
  )
}
