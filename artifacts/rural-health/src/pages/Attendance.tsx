import * as React from "react"
import { useState } from "react"
import { useGetAttendanceLogs, useCreateAttendanceLog, useUpdateAttendanceLog, useGetStaff, getGetAttendanceLogsQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select } from "@/components/ui/select"
import { Clock, LogIn, LogOut } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { formatDate } from "@/lib/utils"

const checkInSchema = z.object({
  staffId: z.coerce.number().min(1, "Staff selection is required"),
  shift: z.enum(["morning", "afternoon", "night"] as const),
})

export default function Attendance() {
  const [dateFilter, setDateFilter] = useState<string>(new Date().toISOString().split('T')[0])
  const [isCheckInOpen, setIsCheckInOpen] = useState(false)

  const queryClient = useQueryClient()

  const { data: logs, isLoading: logsLoading } = useGetAttendanceLogs({
    date: dateFilter
  }, {
    query: {
      queryKey: getGetAttendanceLogsQueryKey({ date: dateFilter })
    }
  })

  // We need staff to populate the select dropdown
  const { data: staffList } = useGetStaff({})

  const createLog = useCreateAttendanceLog()
  const updateLog = useUpdateAttendanceLog()

  const form = useForm<z.infer<typeof checkInSchema>>({
    resolver: zodResolver(checkInSchema),
    defaultValues: {
      staffId: 0,
      shift: "morning"
    }
  })

  function onCheckIn(values: z.infer<typeof checkInSchema>) {
    createLog.mutate({ 
      data: {
        staffId: values.staffId,
        shift: values.shift,
        checkInTime: new Date().toISOString()
      } 
    }, {
      onSuccess: () => {
        setIsCheckInOpen(false)
        form.reset()
        queryClient.invalidateQueries({ queryKey: getGetAttendanceLogsQueryKey() })
      }
    })
  }

  function handleCheckOut(logId: number) {
    updateLog.mutate({
      id: logId,
      data: {
        checkOutTime: new Date().toISOString()
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAttendanceLogsQueryKey() })
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Attendance Logs</h2>
          <p className="text-muted-foreground">Track staff check-ins, check-outs, and active shifts.</p>
        </div>
        <Dialog open={isCheckInOpen} onOpenChange={setIsCheckInOpen}>
          <DialogTrigger asChild>
            <Button><LogIn className="mr-2 h-4 w-4" /> Staff Check-In</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Manual Check-In</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onCheckIn)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="staffId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Staff Member</FormLabel>
                      <FormControl>
                        <Select 
                          value={field.value.toString()} 
                          onChange={e => field.onChange(parseInt(e.target.value))}
                        >
                          <option value="0" disabled>Select staff...</option>
                          {staffList?.map(staff => (
                            <option key={staff.id} value={staff.id}>
                              {staff.name} ({staff.role})
                            </option>
                          ))}
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="shift"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Shift</FormLabel>
                      <FormControl>
                        <Select {...field}>
                          <option value="morning">Morning</option>
                          <option value="afternoon">Afternoon</option>
                          <option value="night">Night</option>
                        </Select>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter className="pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsCheckInOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={createLog.isPending}>
                    {createLog.isPending ? "Recording..." : "Record Check-In"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader className="py-4">
          <div className="flex items-center gap-4">
            <div className="w-48">
              <Input 
                type="date" 
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
            <p className="text-sm text-muted-foreground ml-auto">
              {logs?.length || 0} records found for this date
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {logsLoading ? (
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
                  <TableHead>Shift</TableHead>
                  <TableHead>Check In</TableHead>
                  <TableHead>Check Out</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="h-24 text-center">
                      No attendance records found for this date.
                    </TableCell>
                  </TableRow>
                ) : (
                  logs?.map((log) => {
                    const isCheckedOut = !!log.checkOutTime;
                    return (
                      <TableRow key={log.id}>
                        <TableCell>
                          <div className="font-medium">{log.staffName}</div>
                          <div className="text-xs text-muted-foreground capitalize">{log.staffRole}</div>
                        </TableCell>
                        <TableCell>
                          <span className="capitalize">{log.shift}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-success" />
                            {formatDate(log.checkInTime).split('·')[1] || formatDate(log.checkInTime)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {isCheckedOut ? (
                            <div className="flex items-center gap-2">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              {formatDate(log.checkOutTime).split('·')[1] || formatDate(log.checkOutTime)}
                            </div>
                          ) : (
                            <span className="text-xs font-medium text-warning flex items-center">
                              <span className="relative flex h-2 w-2 mr-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-warning opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-warning"></span>
                              </span>
                              Active
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {!isCheckedOut && (
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleCheckOut(log.id)}
                              disabled={updateLog.isPending}
                            >
                              <LogOut className="h-4 w-4 mr-2" /> 
                              Check Out
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
