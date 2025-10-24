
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
import { createOrUpdateUnit, deleteUnitAction, getNextUnitId } from '@/app/settings/preferences/units/actions';
import type { Unit } from '@/lib/db';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { getUnits } from '@/lib/db';

const formInitialState = { message: '', errors: [] };

function UnitFormDialog({ 
    isOpen, 
    setIsOpen, 
    unitToEdit,
    allUnits,
    onSuccess,
} : {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    unitToEdit?: Unit | null;
    allUnits: Unit[];
    onSuccess?: () => void;
}) {
    const action = createOrUpdateUnit;
    const [state, dispatch] = useActionState(action, formInitialState);
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const [nextId, setNextId] = React.useState('');

    const [isBaseUnit, setIsBaseUnit] = React.useState(unitToEdit?.isBaseUnit ?? true);
    
    React.useEffect(() => {
        if (state.message) {
            if (state.errors && state.errors.length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else {
                toast({ title: 'Success', description: state.message });
                setIsOpen(false);
                onSuccess?.();
            }
        }
    }, [state, toast, setIsOpen, onSuccess]);
    
     React.useEffect(() => {
        if (isOpen && !unitToEdit) {
            getNextUnitId().then(setNextId);
        }
    }, [isOpen, unitToEdit]);
    
    React.useEffect(() => {
        if (unitToEdit) {
            setIsBaseUnit(unitToEdit.isBaseUnit);
        } else {
            setIsBaseUnit(true);
        }
    }, [unitToEdit, isOpen]);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{unitToEdit ? 'Edit' : 'Create'} Unit</DialogTitle>
                </DialogHeader>
                <form ref={formRef} action={dispatch} className="space-y-4">
                    <input type="hidden" name="id" value={unitToEdit?.id || nextId} />
                    
                    <div className="space-y-2">
                        <Label htmlFor="name">Unit Name</Label>
                        <Input id="name" name="name" defaultValue={unitToEdit?.name} />
                        {state.errors?.find(e => e.path.includes('name')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('name'))?.message}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="abbreviation">Abbreviation</Label>
                        <Input id="abbreviation" name="abbreviation" defaultValue={unitToEdit?.abbreviation} />
                    </div>

                    <div className="flex items-center space-x-2">
                        <Checkbox id="isBaseUnit" name="isBaseUnit" checked={isBaseUnit} onCheckedChange={(checked) => setIsBaseUnit(checked as boolean)} />
                        <Label htmlFor="isBaseUnit">This is a base unit (e.g., Pcs, g, m)</Label>
                    </div>

                    {!isBaseUnit && (
                        <div className="space-y-2 p-4 border rounded-md">
                            <Label>Equivalence</Label>
                            <div className="flex items-center gap-2">
                                <span>1</span>
                                 <Select name="parentUnit" defaultValue={unitToEdit?.parentUnit}>
                                    <SelectTrigger className="w-32"><SelectValue placeholder="Base Unit" /></SelectTrigger>
                                    <SelectContent>
                                        {allUnits.filter(u => u.isBaseUnit).map(u => <SelectItem key={u.id} value={u.name}>{u.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <span>=</span>
                                <Input id="conversionFactor" name="conversionFactor" type="number" step="any" defaultValue={unitToEdit?.conversionFactor} className="w-24"/>
                                <Input defaultValue={formRef.current?.name.value || unitToEdit?.name || 'New Unit'} readOnly className="w-24 bg-muted" />
                            </div>
                            <div className="space-y-2">
                                <Label>Conversion Type</Label>
                                <Select name="conversionType" defaultValue={unitToEdit?.conversionType || 'multiply'}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="multiply">Multiply (e.g., 1 Kg = 1000 g)</SelectItem>
                                        <SelectItem value="divide">Divide (e.g., 1 cm = 0.01 m)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <p className="text-xs text-muted-foreground">E.g., 1 Box = 12 Pcs (Select "multiply") or 1 cm = 0.01 m (Select "divide")</p>
                        </div>
                    )}

                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit">{unitToEdit ? 'Save Changes' : 'Create Unit'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

interface UnitsManagementProps {
  units: Unit[];
}

export function UnitsManagement({ units: initialUnits }: UnitsManagementProps) {
  const [units, setUnits] = React.useState(initialUnits);
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [unitToAction, setUnitToAction] = React.useState<Unit | null>(null);
  const { toast } = useToast();

   const fetchUnitsData = React.useCallback(async () => {
    const freshUnits = await getUnits();
    setUnits(freshUnits);
  }, []);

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
      const result = await deleteUnitAction(unitToAction.id);
      if (result.success) {
        toast({ title: 'Success', description: result.message });
        fetchUnitsData();
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
      setIsAlertOpen(false);
      setUnitToAction(null);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Units of Measure</CardTitle>
            <CardDescription>Define base units and their conversions for products.</CardDescription>
          </div>
          <Button onClick={handleAddNew}><PlusCircle className="h-4 w-4 mr-2" /> Add Unit</Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Unit Name</TableHead>
                        <TableHead>Abbreviation</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Conversion</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {units.length > 0 ? (
                        units.map((unit) => (
                            <TableRow key={unit.id}>
                                <TableCell className="font-medium">{unit.name}</TableCell>
                                <TableCell>{unit.abbreviation}</TableCell>
                                <TableCell>{unit.isBaseUnit ? 'Base Unit' : 'Sub-Unit'}</TableCell>
                                <TableCell>{!unit.isBaseUnit ? `1 ${unit.name} = ${unit.conversionFactor || 1} ${unit.parentUnit}` : '-'}</TableCell>
                                <TableCell className="text-right">
                                     <Button variant="ghost" size="icon" onClick={() => handleEdit(unit)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => handleDelete(unit)}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={5} className="h-24 text-center">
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
        allUnits={units}
        onSuccess={fetchUnitsData}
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
