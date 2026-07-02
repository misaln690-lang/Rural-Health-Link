import * as React from "react"
import { useState, useMemo } from "react"
import { useGetMedicines, useCreateMedicine, useGetMedicineTransactions, getGetMedicinesQueryKey } from "@workspace/api-client-react"
import { useQueryClient } from "@tanstack/react-query"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SearchInput } from "@/components/ui/search-input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Pill, AlertCircle, Plus, ChevronRight, Activity, ArrowDownRight, ArrowUpRight } from "lucide-react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { formatDate } from "@/lib/utils"

const medicineSchema = z.object({
  name: z.string().min(1, "Name is required"),
  genericName: z.string().min(1, "Generic name is required"),
  category: z.string().min(1, "Category is required"),
  currentStock: z.coerce.number().min(0, "Stock cannot be negative"),
  minimumStock: z.coerce.number().min(0, "Min stock cannot be negative"),
  unit: z.string().min(1, "Unit is required"),
  batchNumber: z.string().min(1, "Batch number is required"),
  expiryDate: z.string().min(1, "Expiry date is required"),
  supplier: z.string().optional(),
  notes: z.string().optional(),
})

export default function Medicines() {
  const [search, setSearch] = useState("")
  const [lowStockOnly, setLowStockOnly] = useState(false)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [isAddOpen, setIsAddOpen] = useState(false)

  const queryClient = useQueryClient()

  // Main data query
  const { data: medicines, isLoading } = useGetMedicines({ 
    search: search || undefined, 
    lowStockOnly: lowStockOnly || undefined 
  }, { 
    query: { 
      queryKey: getGetMedicinesQueryKey({ search: search || undefined, lowStockOnly: lowStockOnly || undefined }) 
    } 
  })

  // Transactions query
  const { data: transactions, isLoading: isTxLoading } = useGetMedicineTransactions(
    selectedId as number,
    { query: { enabled: !!selectedId, queryKey: ['transactions', selectedId] } }
  )

  const createMedicine = useCreateMedicine()

  const form = useForm<z.infer<typeof medicineSchema>>({
    resolver: zodResolver(medicineSchema),
    defaultValues: {
      name: "",
      genericName: "",
      category: "",
      currentStock: 0,
      minimumStock: 100,
      unit: "tablets",
      batchNumber: "",
      expiryDate: "",
      supplier: "",
      notes: ""
    }
  })

  function onSubmit(values: z.infer<typeof medicineSchema>) {
    createMedicine.mutate({ data: values }, {
      onSuccess: () => {
        setIsAddOpen(false)
        form.reset()
        queryClient.invalidateQueries({ queryKey: getGetMedicinesQueryKey() })
      }
    })
  }

  return (
    <div className="flex h-full gap-6">
      <div className="flex-1 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Medicine Inventory</h2>
            <p className="text-muted-foreground">Manage stock levels, tracking, and replenishment.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="mr-2 h-4 w-4" /> Add Medicine</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
              <DialogHeader className="shrink-0 pb-2 border-b">
                <DialogTitle className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-primary" />
                  Add New Medicine
                </DialogTitle>
                <p className="text-sm text-muted-foreground">Register a new medicine in the PHC formulary</p>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 min-h-0">
                  <div className="flex-1 overflow-y-auto py-4 space-y-5 pr-1">

                    {/* Medicine Identity */}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Medicine Details</p>
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Brand / Trade Name <span className="text-destructive">*</span></FormLabel>
                              <FormControl><Input placeholder="e.g. Paracetamol 500mg" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="genericName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Generic (INN) Name <span className="text-destructive">*</span></FormLabel>
                              <FormControl><Input placeholder="e.g. Acetaminophen" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="category"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Therapeutic Category <span className="text-destructive">*</span></FormLabel>
                              <FormControl>
                                <Select {...field}>
                                  <option value="">— Select category —</option>
                                  <optgroup label="Common">
                                    <option value="Analgesic">Analgesic / Pain Relief</option>
                                    <option value="Antipyretic">Antipyretic / Fever</option>
                                    <option value="Antibiotic">Antibiotic</option>
                                    <option value="Antifungal">Antifungal</option>
                                    <option value="Antiviral">Antiviral</option>
                                  </optgroup>
                                  <optgroup label="Chronic Conditions">
                                    <option value="Antihypertensive">Antihypertensive</option>
                                    <option value="Antidiabetic">Antidiabetic</option>
                                    <option value="Antiasthmatic">Antiasthmatic / Bronchodilator</option>
                                    <option value="Anticonvulsant">Anticonvulsant</option>
                                  </optgroup>
                                  <optgroup label="Nutrition & Supplements">
                                    <option value="Supplement">Vitamin / Supplement</option>
                                    <option value="Electrolyte">Electrolyte / ORS</option>
                                    <option value="IV Fluid">IV Fluid</option>
                                  </optgroup>
                                  <optgroup label="Other">
                                    <option value="Antacid">Antacid / GI</option>
                                    <option value="Antihistamine">Antihistamine / Allergy</option>
                                    <option value="Anthelmintic">Anthelmintic / Deworming</option>
                                    <option value="Antiseptic">Antiseptic / Topical</option>
                                    <option value="Expectorant">Cough / Expectorant</option>
                                    <option value="Consumable">Consumable / Dressing</option>
                                    <option value="Other">Other</option>
                                  </optgroup>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="unit"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Dispensing Unit <span className="text-destructive">*</span></FormLabel>
                              <FormControl>
                                <Select {...field}>
                                  <option value="tablets">Tablets</option>
                                  <option value="capsules">Capsules</option>
                                  <option value="sachets">Sachets</option>
                                  <option value="bottles">Bottles (syrup/suspension)</option>
                                  <option value="vials">Vials (injectable)</option>
                                  <option value="ampoules">Ampoules</option>
                                  <option value="bags">Bags (IV fluid)</option>
                                  <option value="strips">Strips</option>
                                  <option value="pieces">Pieces</option>
                                  <option value="units">Units</option>
                                </Select>
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Stock Info */}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Stock & Alerts</p>
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="currentStock"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Opening Stock <span className="text-destructive">*</span></FormLabel>
                              <FormControl><Input type="number" min="0" placeholder="0" {...field} /></FormControl>
                              <p className="text-xs text-muted-foreground">Quantity received in this batch</p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="minimumStock"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Reorder Level <span className="text-destructive">*</span></FormLabel>
                              <FormControl><Input type="number" min="0" placeholder="50" {...field} /></FormControl>
                              <p className="text-xs text-muted-foreground">Alert triggers when stock falls below this</p>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                    {/* Batch & Supply Info */}
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Batch & Supply</p>
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="batchNumber"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Batch / Lot Number <span className="text-destructive">*</span></FormLabel>
                              <FormControl><Input placeholder="e.g. B-2026-001" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="expiryDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Expiry Date <span className="text-destructive">*</span></FormLabel>
                              <FormControl><Input type="date" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="supplier"
                          render={({ field }) => (
                            <FormItem className="col-span-2">
                              <FormLabel>Supplier / Manufacturer</FormLabel>
                              <FormControl><Input placeholder="e.g. Sun Pharma, Govt Supply, Cipla" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>

                  </div>

                  <DialogFooter className="shrink-0 pt-4 border-t mt-2">
                    <Button type="button" variant="outline" onClick={() => { setIsAddOpen(false); form.reset(); }}>Cancel</Button>
                    <Button type="submit" disabled={createMedicine.isPending} className="min-w-[120px]">
                      {createMedicine.isPending ? "Saving…" : "Add to Formulary"}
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
              <SearchInput 
                placeholder="Search medicine name..." 
                className="max-w-xs" 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Button 
                variant={lowStockOnly ? "destructive" : "outline"}
                onClick={() => setLowStockOnly(!lowStockOnly)}
                className="gap-2"
              >
                <AlertCircle className="h-4 w-4" />
                {lowStockOnly ? "Clear Alert Filter" : "Low Stock Only"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Medicine</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Stock Level</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {medicines?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center">
                        No medicines found.
                      </TableCell>
                    </TableRow>
                  ) : (
                    medicines?.map((med) => {
                      const stockRatio = med.currentStock / med.minimumStock;
                      const isLowStock = med.currentStock <= med.minimumStock;
                      const isCritical = med.currentStock === 0;
                      
                      let progressColor = "bg-success";
                      if (isCritical) progressColor = "bg-destructive";
                      else if (isLowStock) progressColor = "bg-warning";
                      
                      const isExpiringSoon = new Date(med.expiryDate).getTime() < Date.now() + 1000 * 60 * 60 * 24 * 30; // 30 days

                      return (
                        <TableRow 
                          key={med.id}
                          className={`cursor-pointer ${selectedId === med.id ? "bg-muted" : ""}`}
                          onClick={() => setSelectedId(med.id)}
                        >
                          <TableCell>
                            <div className="font-medium">{med.name}</div>
                            <div className="text-xs text-muted-foreground">{med.genericName}</div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{med.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1.5 w-32">
                              <div className="flex items-center justify-between text-xs">
                                <span className={`font-bold font-mono ${isCritical ? "text-destructive" : isLowStock ? "text-warning" : ""}`}>
                                  {med.currentStock} {med.unit}
                                </span>
                                <span className="text-muted-foreground">Min: {med.minimumStock}</span>
                              </div>
                              <Progress value={Math.min(stockRatio * 50, 100)} indicatorColor={progressColor} />
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm">
                              {formatDate(med.expiryDate).split(',')[0]}
                              {isExpiringSoon && <Badge variant="destructive" className="px-1 text-[10px] h-4">Soon</Badge>}
                            </div>
                          </TableCell>
                          <TableCell>
                            <ChevronRight className="h-4 w-4 text-muted-foreground" />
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

      {/* Transaction Side Panel */}
      {selectedId && (
        <Card className="w-80 shrink-0 flex flex-col h-[calc(100vh-8rem)] sticky top-6">
          <CardHeader className="pb-4 border-b">
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Pill className="h-4 w-4 text-primary" />
                  Transaction Log
                </CardTitle>
                <CardDescription className="mt-1">
                  Recent activity
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2 -mt-2" onClick={() => setSelectedId(null)}>
                <Activity className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto p-0">
            {isTxLoading ? (
              <div className="p-4 space-y-4">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : transactions?.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">
                No transactions recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {transactions?.map((tx) => (
                  <div key={tx.id} className="p-4 flex gap-3">
                    <div className={`mt-0.5 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${tx.type === 'replenishment' ? 'bg-success/10 text-success' : 'bg-blue-500/10 text-blue-500'}`}>
                      {tx.type === 'replenishment' ? <ArrowDownRight className="h-3 w-3" /> : <ArrowUpRight className="h-3 w-3" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium">
                          {tx.type === 'replenishment' ? 'Added' : 'Issued'} <span className="font-mono">{tx.quantity}</span>
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        By {tx.performedBy} • {formatDate(tx.createdAt)}
                      </div>
                      {tx.notes && (
                        <div className="text-xs mt-2 bg-muted p-2 rounded">
                          {tx.notes}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
