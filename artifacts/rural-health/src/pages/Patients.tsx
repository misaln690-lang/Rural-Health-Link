import * as React from "react"
import { useState } from "react"
import { useGetPatients, useCreatePatient, useGetFootfallStats, getGetPatientsQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SearchInput } from "@/components/ui/search-input"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select } from "@/components/ui/select"
import { UserRound, Plus, Users, Clock, ArrowRight } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { formatDate } from "@/lib/utils"
import { PatientStatus, PatientType, PatientInputGender } from "@workspace/api-client-react"

const patientSchema = z.object({
  name: z.string().min(1, "Name is required"),
  age: z.coerce.number().min(0, "Age must be positive"),
  gender: z.enum(["male", "female", "other"] as const),
  type: z.enum(["OPD", "IPD"] as const),
  diagnosis: z.string().min(1, "Primary complaint/diagnosis required"),
  phone: z.string().optional(),
  assignedDoctor: z.string().optional()
})

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'waiting': return <Badge variant="warning">Waiting</Badge>;
    case 'in-consultation': return <Badge variant="default" className="bg-blue-500 hover:bg-blue-600">In Consultation</Badge>;
    case 'admitted': return <Badge variant="destructive">Admitted</Badge>;
    case 'discharged': return <Badge variant="success">Discharged</Badge>;
    default: return <Badge variant="outline">{status}</Badge>;
  }
}

export default function Patients() {
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState<"OPD" | "IPD" | undefined>(undefined)
  const [isAddOpen, setIsAddOpen] = useState(false)

  const queryClient = useQueryClient()

  const { data: patients, isLoading } = useGetPatients({
    search: search || undefined,
    type: typeFilter
  }, {
    query: {
      queryKey: getGetPatientsQueryKey({ search: search || undefined, type: typeFilter })
    }
  })

  const { data: stats } = useGetFootfallStats({})

  const createPatient = useCreatePatient()

  const form = useForm<z.infer<typeof patientSchema>>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      name: "",
      age: 30,
      gender: "male",
      type: "OPD",
      diagnosis: "",
      phone: "",
      assignedDoctor: ""
    }
  })

  function onSubmit(values: z.infer<typeof patientSchema>) {
    createPatient.mutate({ data: values }, {
      onSuccess: () => {
        setIsAddOpen(false)
        form.reset()
        queryClient.invalidateQueries({ queryKey: getGetPatientsQueryKey() })
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Patient Register</h2>
          <p className="text-muted-foreground">Manage incoming patients, status, and flow.</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="mr-2 h-4 w-4" /> Check-in Patient</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>New Patient Check-in</DialogTitle>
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
                    name="age"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Age</FormLabel>
                        <FormControl><Input type="number" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="gender"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Gender</FormLabel>
                        <FormControl>
                          <Select {...field}>
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                            <option value="other">Other</option>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Visit Type</FormLabel>
                        <FormControl>
                          <Select {...field}>
                            <option value="OPD">Outpatient (OPD)</option>
                            <option value="IPD">Inpatient (IPD)</option>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="assignedDoctor"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Assign Doctor</FormLabel>
                        <FormControl>
                          <Select {...field}>
                            <option value="">Auto-assign</option>
                            <option value="Dr. Sharma">Dr. Sharma</option>
                            <option value="Dr. Patel">Dr. Patel</option>
                          </Select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="diagnosis"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Primary Complaint</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={createPatient.isPending}>
                    {createPatient.isPending ? "Checking in..." : "Check In"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Total Today</p>
              <h3 className="text-2xl font-bold">{stats?.total || 0}</h3>
            </div>
            <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">OPD</p>
              <h3 className="text-2xl font-bold">{stats?.opd || 0}</h3>
            </div>
            <div className="h-10 w-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
              <UserRound className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Waiting</p>
              <h3 className="text-2xl font-bold">
                {patients?.filter(p => p.status === 'waiting').length || 0}
              </h3>
            </div>
            <div className="h-10 w-10 rounded-full bg-warning/20 flex items-center justify-center text-warning-foreground">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="py-4 flex flex-row items-center justify-between">
          <div className="flex items-center gap-4">
            <SearchInput 
              placeholder="Search by name or ID..." 
              className="w-64" 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="flex gap-2">
              <Button 
                variant={typeFilter === undefined ? "secondary" : "outline"}
                size="sm"
                onClick={() => setTypeFilter(undefined)}
              >All</Button>
              <Button 
                variant={typeFilter === "OPD" ? "secondary" : "outline"}
                size="sm"
                onClick={() => setTypeFilter("OPD")}
              >OPD</Button>
              <Button 
                variant={typeFilter === "IPD" ? "secondary" : "outline"}
                size="sm"
                onClick={() => setTypeFilter("IPD")}
              >IPD</Button>
            </div>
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
                  <TableHead>Patient Details</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Complaint</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {patients?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center">
                      No patients found.
                    </TableCell>
                  </TableRow>
                ) : (
                  patients?.map((patient) => (
                    <TableRow key={patient.id}>
                      <TableCell>
                        <div className="font-medium">{patient.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {patient.age}y • {patient.gender}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={patient.type === 'IPD' ? "secondary" : "outline"}>
                          {patient.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[200px] truncate">
                        {patient.diagnosis}
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {formatDate(patient.checkInTime).split('·')[1]}
                        </div>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={patient.status} />
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm">Update</Button>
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
