
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Edit, PlusCircle, Trash2 } from 'lucide-react';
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
import { saveUnit, deleteUnit } from '@/app/settings/preferences/units/actions';
import type { ProductCategory, Unit } from '@/lib/db';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Checkbox } from '../ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '@/components/ui/badge';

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
    const action = unitToEdit ? saveUnit : saveUnit;
    const [state, dispatch, isPending] = useActionState(action, formInitialState);
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    
    const [isBase, setIsBase] = React.useState(unitToEdit ? unitToEdit.isBaseUnit : true);

    React.useEffect(() => {
        if (state.message) {
            if (state.errors && state.errors.length > 0) {
                toast({ variant: 'destructive', title: 'Error', description: state.message });
            } else {
                toast({ title: 'Success', description: state.message });
                setIsOpen(false);
                onSuccess?.();
            }
             // Reset the state after handling the message
            formRef.current?.reset();
            // This is a way to reset the action state. A more official API may come later.
            (dispatch as any)({ type: 'RESET' });
        }
    }, [state, toast, setIsOpen, onSuccess, dispatch]);

    React.useEffect(() => {
        if (isOpen) {
          setIsBase(unitToEdit ? unitToEdit.isBaseUnit ?? false : true);
        } else {
          formRef.current?.reset();
        }
    }, [isOpen, unitToEdit]);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{unitToEdit ? 'Edit' : 'Create'} Unit</DialogTitle>
                </DialogHeader>
                <form ref={formRef} action={dispatch} className="space-y-4">
                    <input type="hidden" name="isBaseUnit" value={String(isBase)} />
                     {unitToEdit && <input type="hidden" name="originalName" value={unitToEdit.name} />}
                    
                    <div className="space-y-2">
                        <Label htmlFor="name">Unit Name</Label>
                        <Input id="name" name="name" defaultValue={unitToEdit?.name} placeholder="e.g., Piece, Dozen, Kilogram" />
                         {state.errors?.find(e => e.path.includes('name')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('name'))?.message}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="abbreviation">Abbreviation</Label>
                        <Input id="abbreviation" name="abbreviation" defaultValue={unitToEdit?.abbreviation} placeholder="e.g., pc, dz, kg" />
                         {state.errors?.find(e => e.path.includes('abbreviation')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('abbreviation'))?.message}</p>}
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox id="isBaseUnitCheck" checked={isBase} onCheckedChange={(checked) => setIsBase(checked as boolean)} />
                      <Label htmlFor="isBaseUnitCheck">This is a base unit</Label>
                    </div>

                    {!isBase && (
                         <div className="space-y-2">
                            <Label>Conversion to Base Unit</Label>
                             <div className="flex items-center gap-2">
                                <p className="text-sm">1 {unitToEdit?.name || 'Unit'}</p>
                                <span>=</span>
                                <Input id="conversionFactor" name="conversionFactor" type="number" step="any" placeholder="Factor" defaultValue={unitToEdit?.conversionFactor} className="w-24" />
                                <RadioGroup name="conversionType" defaultValue={unitToEdit?.conversionType || 'multiply'} className="flex gap-2">
                                    <div className="flex items-center space-x-1"><RadioGroupItem value="multiply" id="multiply" /><Label htmlFor="multiply" className="font-normal">x</Label></div>
                                    <div className="flex items-center space-x-1"><RadioGroupItem value="divide" id="divide" /><Label htmlFor="divide" className="font-normal">/</Label></div>
                                </RadioGroup>
                                <Select name="parentUnit" defaultValue={unitToEdit?.parentUnit}>
                                    <SelectTrigger className="w-48"><SelectValue placeholder="Select Base Unit" /></SelectTrigger>
                                    <SelectContent>
                                        {allUnits.filter(u => u.isBaseUnit).map(u => (
                                            <SelectItem key={u.name} value={u.name}>{u.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                             </div>
                             {state.errors?.find(e => e.path.includes('parentUnit')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('parentUnit'))?.message}</p>}
                        </div>
                    )}

                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit" disabled={isPending}>{unitToEdit ? 'Save Changes' : 'Create Unit'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

interface UnitsManagementProps {
  categories: ProductCategory[];
  units: Unit[];
}

export function UnitsManagement({ categories, units: initialUnits }: UnitsManagementProps) {
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [unitToAction, setUnitToAction] = React.useState<Unit | null>(null);
  const [units, setUnits] = React.useState(initialUnits);
  const { toast } = useToast();

  React.useEffect(() => {
      setUnits(initialUnits);
  }, [initialUnits]);
  
  const handleSuccess = () => {
      // In a real app, you would re-fetch the data here.
      // For now, we assume the action will trigger a page reload via `revalidatePath`.
  }

  const handleAddNew = () => {
      setUnitToAction(null);
      setIsFormOpen(true);
  };
  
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
        const result = await deleteUnit(unitToAction.name);
        if (result.message.includes('success')) {
          toast({ title: 'Success', description: result.message });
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
                <CardDescription>Manage all measurement units available in the system.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleAddNew}><PlusCircle className="h-4 w-4 mr-2" />Add Unit</Button>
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
                            units.map(unit => (
                                <TableRow key={unit.name}>
                                    <TableCell className="font-medium">{unit.name}</TableCell>
                                    <TableCell>{unit.abbreviation}</TableCell>
                                    <TableCell>
                                        <Badge variant={unit.isBaseUnit ? 'default' : 'secondary'}>
                                            {unit.isBaseUnit ? 'Base Unit' : 'Sub Unit'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {!unit.isBaseUnit ? `1 ${unit.name} = ${unit.conversionFactor} ${unit.conversionType === 'divide' ? '/' : 'x'} ${unit.parentUnit}` : '-'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(unit)}><Edit className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleDelete(unit)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                             <TableRow>
                                <TableCell colSpan={5} className="h-24 text-center">No units defined.</TableCell>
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
            onSuccess={handleSuccess}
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
