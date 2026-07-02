import * as React from "react"
import { useState } from "react"
import { useGetStaff, useCreateStaffMember, useGetStaffDutySummary, getGetStaffQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select } from "@/components/ui/select"
import { Plus, UserRound, Phone, Stethoscope, BriefcaseMedical } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"

const staffSchema = z.object({
  name: z.string().min(1, "Name is required"),
  role: z.enum(["doctor", "nurse", "pharmacist", "administrator", "healthcare_worker"] as const),
  department: z.string().min(1, "Department is required"),
  phone: z.string().min(1, "Phone is required"),
  email: z.string().email().optional().or(z.literal("")),
  shift: z.enum(["morning", "afternoon", "night"] as const),
  qualifications: z.string().optional()
})

function RoleBadge({ role }: { role: string }) {
  switch (role) {
    case 'doctor': return <Badge variant="default" className="bg-blue-500 hover:bg-blue-600">Doctor</Badge>;
    case 'nurse': return <Badge variant="success">Nurse</Badge>;
    case 'pharmacist': return <Badge variant="default" className="bg-purple-500 hover:bg-purple-600">Pharmacist</Badge>;
    case 'administrator': return <Badge variant="warning">Admin</Badge>;
    case 'healthcare_worker': return <Badge variant="default" className="bg-teal-500 hover:bg-teal-600">Worker</Badge>;
    default: return <Badge variant="outline">{role}</Badge>;
  }
}

export default function Staff() {
  const [roleFilter, setRoleFilter] = useState<string>("")
  const [isAddOpen, setIsAddOpen] = useState(false)

  const queryClient = useQueryClient()

  const { data: staff, isLoading } = useGetStaff({
    role: roleFilter || undefined
  }, {
    query: {
      queryKey: getGetStaffQueryKey({ role: roleFilter || undefined })
    }
  })

  const { data: summary } = useGetStaffDutySummary()

  const createStaff = useCreateStaffMember()

  const form = useForm<z.infer<typeof staffSchema>>({
    resolver: zodResolver(staffSchema),
    defaultValues: {
      name: "",
      role: "nurse",
      department: "General Ward",
      phone: "",
      email: "",
      shift: "morning",
      qualifications: ""
    }
  })

  function onSubmit(values: z.infer<typeof staffSchema>) {
    createStaff.mutate({ data: values }, {
      onSuccess: () => {
        setIsAddOpen(false)
        form.reset()
        queryClient.invalidateQueries({ queryKey: getGetStaffQueryKey() })
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Staff Roster</h2>
          <p className="text-muted-foreground">Manage personnel, roles, and duty status.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Add Staff</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Staff Member</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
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
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="department"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="shift"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Primary Shift</FormLabel>
                        <FormControl>
                          <Select {...field}>
                            <option value="morning">Morning (08:00 - 16:00)</option>
                            <option value="afternoon">Afternoon (16:00 - 00:00)</option>
                            <option value="night">Night (00:00 - 08:00)</option>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="qualifications"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Qualifications (Optional)</FormLabel>
                      <FormControl><Input {...field} placeholder="e.g. MBBS, MD" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={createStaff.isPending}>
                    {createStaff.isPending ? "Adding..." : "Add Staff"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center text-primary shrink-0">
              <UserRound className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total On Duty</p>
              <div className="flex items-baseline gap-2">
                <h3 className="text-2xl font-bold">{summary?.totalOnDuty || 0}</h3>
                <span className="text-sm text-muted-foreground">active now</span>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {summary?.byRole.filter(r => ['doctor', 'nurse'].includes(r.role)).map(roleStat => (
          <Card key={roleStat.role}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className={`h-12 w-12 rounded-full flex items-center justify-center shrink-0 ${roleStat.role === 'doctor' ? 'bg-blue-500/10 text-blue-500' : 'bg-success/10 text-success'}`}>
                {roleStat.role === 'doctor' ? <Stethoscope className="h-6 w-6" /> : <BriefcaseMedical className="h-6 w-6" />}
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground capitalize">{roleStat.role}s</p>
                <div className="flex items-baseline gap-2">
                  <h3 className="text-2xl font-bold">{roleStat.onDuty}</h3>
                  <span className="text-sm text-muted-foreground">/ {roleStat.onDuty + roleStat.offDuty + (roleStat.onLeave || 0)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="py-4">
          <div className="flex gap-2">
            <Button 
              variant={!roleFilter ? "secondary" : "outline"}
              size="sm"
              onClick={() => setRoleFilter("")}
            >All Roles</Button>
            <Button 
              variant={roleFilter === "doctor" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setRoleFilter("doctor")}
            >Doctors</Button>
            <Button 
              variant={roleFilter === "nurse" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setRoleFilter("nurse")}
            >Nurses</Button>
            <Button 
              variant={roleFilter === "pharmacist" ? "secondary" : "outline"}
              size="sm"
              onClick={() => setRoleFilter("pharmacist")}
            >Pharmacists</Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Staff Member</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Shift</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {staff?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No staff members found.
                    </TableCell>
                  </TableRow>
                ) : (
                  staff?.map((member) => (
                    <TableRow key={member.id}>
                      <TableCell>
                        <div className="font-medium">{member.name}</div>
                        <div className="flex items-center text-xs text-muted-foreground mt-1">
                          <Phone className="h-3 w-3 mr-1" /> {member.phone}
                        </div>
                      </TableCell>
                      <TableCell>
                        <RoleBadge role={member.role} />
                      </TableCell>
                      <TableCell>{member.department}</TableCell>
                      <TableCell className="capitalize">{member.shift}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className={`w-2.5 h-2.5 rounded-full ${
                            member.status === 'on_duty' ? 'bg-success' : 
                            member.status === 'on_leave' ? 'bg-warning' : 'bg-muted-foreground'
                          }`} />
                          <span className="text-sm capitalize">{member.status.replace('_', ' ')}</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
