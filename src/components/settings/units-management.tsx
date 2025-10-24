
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
import { createUnit, updateUnit, deleteUnit } from '@/app/settings/preferences/units/actions';
import type { Unit, UnitOfMeasure } from '@/lib/db';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '../ui/accordion';
import { getUnits } from '@/lib/db';

const formInitialState = { message: '', errors: [] };

function UomFormDialog({
    isOpen,
    setIsOpen,
    uomToEdit,
    onSuccess,
}: {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    uomToEdit?: UnitOfMeasure | null;
    onSuccess?: () => void;
}) {
    const action = uomToEdit ? updateUnit : createUnit;
    const [state, dispatch] = useActionState(action, formInitialState);
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const [uomId, setUomId] = React.useState('');
    const [units, setUnits] = React.useState<Unit[]>([]);
    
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
        if (isOpen) {
            if (uomToEdit) {
                setUomId(uomToEdit.id);
                setUnits(uomToEdit.units);
            } else {
                const newId = `uom-${Date.now()}`;
                setUomId(newId);
                setUnits([{ id: `unit-${Date.now()}`, name: '', abbreviation: '', factor: 1 }]);
            }
        } else {
            formRef.current?.reset();
            setUnits([]);
        }
    }, [isOpen, uomToEdit]);
    
    const handleUnitChange = (index: number, field: keyof Unit, value: string | number) => {
        const newUnits = [...units];
        (newUnits[index] as any)[field] = value;
        setUnits(newUnits);
    };

    const handleAddUnit = () => {
        setUnits([...units, { id: `unit-${Date.now()}`, name: '', abbreviation: '', factor: 1 }]);
    };

    const handleRemoveUnit = (indexToRemove: number) => {
        setUnits(units.filter((_, index) => index !== indexToRemove));
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{uomToEdit ? 'Edit' : 'Create'} Unit of Measure</DialogTitle>
                </DialogHeader>
                <form ref={formRef} action={dispatch} className="space-y-4">
                    <input type="hidden" name="id" value={uomId} />
                    <input type="hidden" name="units" value={JSON.stringify(units)} />

                    <div className="space-y-2">
                        <Label htmlFor="name">UoM Name (e.g., Length, Weight)</Label>
                        <Input id="name" name="name" defaultValue={uomToEdit?.name} />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="baseUnit">Base Unit Abbreviation (e.g., m, kg, pcs)</Label>
                        <Input id="baseUnit" name="baseUnit" defaultValue={uomToEdit?.baseUnit} />
                    </div>

                    <div className="space-y-2">
                        <Label>Units</Label>
                        <div className="space-y-2 rounded-md border p-2">
                             {units.map((unit, index) => (
                                <div key={unit.id} className="flex items-center gap-2">
                                    <Input placeholder="Unit Name" value={unit.name} onChange={(e) => handleUnitChange(index, 'name', e.target.value)} />
                                    <Input placeholder="Abbr." value={unit.abbreviation} onChange={(e) => handleUnitChange(index, 'abbreviation', e.target.value)} className="w-20" />
                                    <Input placeholder="Factor" type="number" value={unit.factor} onChange={(e) => handleUnitChange(index, 'factor', Number(e.target.value))} className="w-24" />
                                    <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveUnit(index)} disabled={units.length === 1}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                </div>
                            ))}
                            <Button type="button" variant="outline" size="sm" onClick={handleAddUnit}>Add Unit</Button>
                        </div>
                         <p className="text-xs text-muted-foreground">The factor should convert the unit to the base unit (e.g., for base 'm', unit 'cm' has factor 0.01).</p>
                    </div>

                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit">{uomToEdit ? 'Save Changes' : 'Create UoM'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

interface UnitsManagementProps {
  units: UnitOfMeasure[];
}

export function UnitsManagement({ units: initialUnits }: UnitsManagementProps) {
  const [units, setUnits] = React.useState(initialUnits);
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [uomToAction, setUomToAction] = React.useState<UnitOfMeasure | null>(null);
  const { toast } = useToast();

   const fetchUnitsData = React.useCallback(async () => {
    const freshUnits = await getUnits();
    setUnits(freshUnits);
  }, []);

   React.useEffect(() => {
    setUnits(initialUnits);
  }, [initialUnits]);

  const handleAddNew = () => {
    setUomToAction(null);
    setIsFormOpen(true);
  }

  const handleEdit = (uom: UnitOfMeasure) => {
    setUomToAction(uom);
    setIsFormOpen(true);
  };
  
  const handleDelete = (uom: UnitOfMeasure) => {
    setUomToAction(uom);
    setIsAlertOpen(true);
  };

  const confirmDelete = async () => {
    if (uomToAction) {
      const result = await deleteUnit(uomToAction.id);
      if (result.success) {
        toast({ title: 'Success', description: result.message });
        fetchUnitsData();
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
      setIsAlertOpen(false);
      setUomToAction(null);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Units of Measure</CardTitle>
            <CardDescription>Define groups of units and their conversion factors.</CardDescription>
          </div>
          <Button onClick={handleAddNew}><PlusCircle className="h-4 w-4 mr-2" /> Add UoM Group</Button>
        </CardHeader>
        <CardContent>
          <Accordion type="multiple" className="w-full space-y-2">
            {units.map((uom) => (
              <AccordionItem key={uom.id} value={uom.id} className="border-b-0">
                  <div className="flex items-center justify-between rounded-lg border p-3 bg-muted/50">
                    <AccordionTrigger className="text-lg font-semibold flex-1">
                        {uom.name} (Base: {uom.baseUnit})
                    </AccordionTrigger>
                    <div className="flex gap-1 ml-4">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(uom)}><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(uom)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </div>
                <AccordionContent className="p-2 pl-10">
                  <ul className="list-disc pl-5 text-sm space-y-1">
                    {uom.units.map(unit => (
                        <li key={unit.id}>
                            <strong>{unit.name} ({unit.abbreviation}):</strong> 1 {unit.abbreviation} = {unit.factor} {uom.baseUnit}
                        </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
           {units.length === 0 && (
                <div className="text-center text-muted-foreground py-10">No unit groups found.</div>
            )}
        </CardContent>
      </Card>
      <UomFormDialog
        isOpen={isFormOpen}
        setIsOpen={setIsFormOpen}
        uomToEdit={uomToAction}
        onSuccess={fetchUnitsData}
      />
       <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the 
                <span className="font-bold"> "{uomToAction?.name}"</span> group and all its units.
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
