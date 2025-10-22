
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
import { saveUnit, deleteUnit } from '@/app/settings/preferences/units/actions';
import type { ProductCategory, Unit } from '@/lib/db';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';

const formInitialState = { message: '', errors: [] };

function UnitFormDialog({ 
    isOpen, 
    setIsOpen, 
    category,
    unitToEdit,
    onSuccess,
} : {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    category: ProductCategory;
    unitToEdit?: Unit | null;
    onSuccess?: () => void;
}) {
    const [state, dispatch] = useActionState(saveUnit, formInitialState);
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);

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
        if (!isOpen) {
            formRef.current?.reset();
        }
    }, [isOpen]);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{unitToEdit ? 'Edit' : 'Create'} Unit for {category.name}</DialogTitle>
                </DialogHeader>
                <form ref={formRef} action={dispatch} className="space-y-4">
                    <input type="hidden" name="categoryName" value={category.name} />
                    
                    <div className="space-y-2">
                        <Label htmlFor="name">Unit Name</Label>
                        <Input id="name" name="name" defaultValue={unitToEdit?.name} placeholder="e.g., Box, Dozen" />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="abbreviation">Abbreviation</Label>
                        <Input id="abbreviation" name="abbreviation" defaultValue={unitToEdit?.abbreviation} placeholder="e.g., box, dz" />
                    </div>
                    
                    <div className="space-y-2">
                         <Label>Conversion from Base Unit ({category.baseUnit})</Label>
                         <div className="flex items-center gap-2">
                            <RadioGroup name="conversionType" defaultValue={unitToEdit?.conversionType || "multiply"} className="flex gap-4">
                                <div className="flex items-center space-x-2"><RadioGroupItem value="multiply" id="multiply" /><Label htmlFor="multiply">Multiply By</Label></div>
                                <div className="flex items-center space-x-2"><RadioGroupItem value="divide" id="divide" /><Label htmlFor="divide">Divide By</Label></div>
                            </RadioGroup>
                            <Input id="conversionFactor" name="conversionFactor" type="number" step="any" placeholder="e.g., 12" defaultValue={unitToEdit?.conversionFactor} />
                         </div>
                    </div>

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
  categories: ProductCategory[];
}

export function UnitsManagement({ categories }: UnitsManagementProps) {
    const [isFormOpen, setIsFormOpen] = React.useState(false);
    const [isAlertOpen, setIsAlertOpen] = React.useState(false);
    const [unitToAction, setUnitToAction] = React.useState<{unit: Unit, category: ProductCategory} | null>(null);
    const [selectedCategory, setSelectedCategory] = React.useState<ProductCategory | null>(null);

    const { toast } = useToast();

    const handleAddNew = (category: ProductCategory) => {
        setSelectedCategory(category);
        setUnitToAction(null);
        setIsFormOpen(true);
    };
    
    const handleEdit = (unit: Unit, category: ProductCategory) => {
        setSelectedCategory(category);
        setUnitToAction({unit, category});
        setIsFormOpen(true);
    };

    const handleDelete = (unit: Unit, category: ProductCategory) => {
        setUnitToAction({unit, category});
        setIsAlertOpen(true);
    };
    
    const confirmDelete = async () => {
        if (unitToAction) {
          const result = await deleteUnit(unitToAction.category.name, unitToAction.unit.name);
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
      <div className="space-y-4">
        {categories.map(category => (
             <Card key={category.name}>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>{category.name} <span className="text-muted-foreground text-sm font-normal">(Base Unit: {category.baseUnit})</span></CardTitle>
                    <Button variant="outline" size="sm" onClick={() => handleAddNew(category)}><PlusCircle className="h-4 w-4 mr-2" />Add Unit</Button>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Unit Name</TableHead>
                                <TableHead>Abbreviation</TableHead>
                                <TableHead>Conversion</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {(category.units || []).map(unit => (
                                <TableRow key={unit.name}>
                                    <TableCell className="font-medium">{unit.name}</TableCell>
                                    <TableCell>{unit.abbreviation}</TableCell>
                                    <TableCell>1 {unit.name} = {unit.conversionFactor} {unit.conversionType === 'multiply' ? `x ${category.baseUnit}` : `/ ${category.baseUnit}`}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleEdit(unit, category)}><Edit className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" onClick={() => handleDelete(unit, category)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                             {(!category.units || category.units.length === 0) && (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">No sub-units defined for this category.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        ))}
      </div>
       {selectedCategory && (
        <UnitFormDialog 
            isOpen={isFormOpen}
            setIsOpen={setIsFormOpen}
            category={selectedCategory}
            unitToEdit={unitToAction?.unit}
            onSuccess={() => { /* In a real app, you would re-fetch the categories here */ }}
        />
       )}
       <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the 
                        <span className="font-bold"> "{unitToAction?.unit.name}"</span> unit.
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
