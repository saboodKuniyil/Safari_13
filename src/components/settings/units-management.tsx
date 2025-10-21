

'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle, Trash2, Edit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useActionState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createUnit, updateUnit, deleteUnitAction } from '@/app/settings/preferences/units/actions';
import type { Unit } from '@/components/purchase/products-list';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { ColumnDef, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

const addInitialState = { message: '', errors: {} };

export function UnitFormDialog({ 
    isOpen, 
    setIsOpen, 
    unitToEdit,
    baseUnits,
    onSuccess
} : {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    unitToEdit?: Unit | null;
    baseUnits: Unit[];
    onSuccess?: () => void;
}) {
    const action = unitToEdit ? updateUnit : createUnit;
    const [state, dispatch] = useActionState(action, addInitialState);
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const [isBaseUnit, setIsBaseUnit] = React.useState(unitToEdit?.isBaseUnit ?? true);
    const [conversionType, setConversionType] = React.useState<'multiply' | 'divide'>(unitToEdit?.conversionType ?? 'multiply');

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && Object.keys(state.errors).length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else {
                toast({ title: 'Success', description: state.message });
                setIsOpen(false);
                onSuccess?.();
            }
        }
    }, [state, toast, setIsOpen, onSuccess]);

    React.useEffect(() => {
        if (isOpen) {
            setIsBaseUnit(unitToEdit?.isBaseUnit ?? true);
            setConversionType(unitToEdit?.conversionType ?? 'multiply');
            formRef.current?.reset();
        }
    }, [isOpen, unitToEdit]);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{unitToEdit ? 'Edit' : 'Add New'} Unit</DialogTitle>
                    <DialogDescription>{unitToEdit ? 'Update the details for this unit.' : 'Define a new unit of measure.'}</DialogDescription>
                </DialogHeader>
                <form ref={formRef} action={dispatch} className="grid gap-4 py-4">
                    {unitToEdit && <input type="hidden" name="originalName" value={unitToEdit.name} />}
                    <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input id="name" name="name" defaultValue={unitToEdit?.name} />
                        {state.errors?.name && <p className="text-red-500 text-xs">{state.errors.name[0]}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="abbreviation">Abbreviation</Label>
                        <Input id="abbreviation" name="abbreviation" defaultValue={unitToEdit?.abbreviation} />
                        {state.errors?.abbreviation && <p className="text-red-500 text-xs">{state.errors.abbreviation[0]}</p>}
                    </div>
                    <div className="flex items-center space-x-2">
                        <Checkbox id="isBaseUnit" name="isBaseUnit" checked={isBaseUnit} onCheckedChange={(checked) => setIsBaseUnit(checked as boolean)} value="true" />
                        <Label htmlFor="isBaseUnit">This is a base unit</Label>
                    </div>

                    {!isBaseUnit && (
                        <div className="space-y-4 rounded-md border p-4">
                             <p className="text-sm text-muted-foreground">Define how this unit relates to its parent.</p>
                            <div className="space-y-2">
                                <Label htmlFor="parentUnit">Parent Unit</Label>
                                <Select name="parentUnit" defaultValue={unitToEdit?.parentUnit}>
                                    <SelectTrigger><SelectValue placeholder="Select a parent unit"/></SelectTrigger>
                                    <SelectContent>
                                        {baseUnits.map(unit => (
                                            <SelectItem key={unit.name} value={unit.name}>{unit.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {state.errors?.parentUnit && <p className="text-red-500 text-xs">{state.errors.parentUnit[0]}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label>Conversion Logic</Label>
                                <RadioGroup name="conversionType" value={conversionType} onValueChange={(v) => setConversionType(v as 'multiply' | 'divide')} className="flex gap-4">
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="multiply" id="multiply" />
                                    <Label htmlFor="multiply" className="font-normal">Multiply</Label>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="divide" id="divide" />
                                    <Label htmlFor="divide" className="font-normal">Divide</Label>
                                  </div>
                                </RadioGroup>
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="conversionFactor">Conversion Factor</Label>
                                <Input id="conversionFactor" name="conversionFactor" type="number" step="any" placeholder="e.g., 12" defaultValue={unitToEdit?.conversionFactor} />
                                <p className="text-xs text-muted-foreground">
                                    Example: 1 {baseUnits.find(u => u.name === formRef.current?.parentUnit.value)?.name || 'Parent'} = {formRef.current?.conversionFactor.value || 'X'} {formRef.current?.name.value || 'Child'}.
                                </p>
                                {state.errors?.conversionFactor && <p className="text-red-500 text-xs">{state.errors.conversionFactor[0]}</p>}
                            </div>
                        </div>
                    )}
                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit">{unitToEdit ? 'Save Changes' : 'Create Unit'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

interface UnitsManagementProps {
  units: Unit[];
}

export function UnitsManagement({ units: initialUnits }: UnitsManagementProps) {
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [unitToAction, setUnitToAction] = React.useState<Unit | null>(null);
  const [units, setUnits] = React.useState<Unit[]>(initialUnits);
  const { toast } = useToast();
  
  React.useEffect(() => {
    setUnits(initialUnits);
  }, [initialUnits]);


  const handleAddNew = () => {
    setUnitToAction(null);
    setIsFormOpen(true);
  }

  const handleEdit = (unit: Unit) => {
    setUnitToAction(unit);
    setIsFormOpen(true);
  };

  const handleDelete = (unit: Unit) => {
    setUnitToAction(unit);
    setIsAlertOpen(true);
  };

  const confirmDelete = async () => {
    if (unitToAction) {
      const result = await deleteUnitAction(unitToAction.name);
      if (result.message.includes('success')) {
        toast({ title: 'Success', description: result.message });
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
      setIsAlertOpen(false);
      setUnitToAction(null);
    }
  };
  
    const columns: ColumnDef<Unit>[] = [
    {
      accessorKey: 'name',
      header: 'Unit Name',
      cell: ({ row }) => <div className="font-medium">{row.original.name}</div>
    },
    {
      accessorKey: 'abbreviation',
      header: 'Abbreviation',
      cell: ({ row }) => <div>{row.original.abbreviation}</div>
    },
    {
      accessorKey: 'isBaseUnit',
      header: 'Type',
      cell: ({ row }) => <div>{row.original.isBaseUnit ? 'Base Unit' : 'Child Unit'}</div>
    },
     {
      id: 'relationship',
      header: 'Relationship',
      cell: ({ row }) => {
          if (!row.original.isBaseUnit && row.original.parentUnit) {
              return `1 ${row.original.parentUnit} = ${row.original.conversionFactor} ${row.original.abbreviation}`
          }
          return null;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="icon" onClick={() => handleEdit(row.original)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleDelete(row.original)}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ),
    }
  ];

  const table = useReactTable({
    data: units,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Units of Measure</CardTitle>
            <CardDescription>Manage the list of units used for products.</CardDescription>
          </div>
           <Button onClick={handleAddNew}><PlusCircle className="mr-2 h-4 w-4" /> Add Unit</Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
                <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                            <TableHead key={header.id} className="p-2">
                            {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                            </TableHead>
                        ))}
                    </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {table.getRowModel().rows?.length ? (
                        table.getRowModel().rows.map((row) => (
                            <TableRow key={row.id}>
                            {row.getVisibleCells().map((cell) => (
                                <TableCell key={cell.id} className="p-2">
                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                </TableCell>
                            ))}
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={columns.length} className="h-24 text-center">
                                No units found.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <UnitFormDialog
        isOpen={isFormOpen}
        setIsOpen={setIsFormOpen}
        unitToEdit={unitToAction}
        baseUnits={units.filter(u => u.isBaseUnit)}
      />
      <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the 
                <span className="font-bold"> "{unitToAction?.name}"</span> unit.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={confirmDelete} className="bg-destructive hover:bg-destructive/90">
                    Delete
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
