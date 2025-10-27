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
import { 
    createAdhocItem, 
    updateAdhocItem, 
    deleteAdhocItem,
    getNextAdhocItemId
} from '@/app/settings/preferences/purchase/actions';
import type { AdhocItem } from '@/lib/db';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const formInitialState = { message: '', errors: [] };

function AdhocItemFormDialog({ 
    isOpen, 
    setIsOpen, 
    itemToEdit,
    onSuccess
} : {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    itemToEdit?: AdhocItem | null;
    onSuccess?: () => void;
}) {
    const action = itemToEdit ? updateAdhocItem : createAdhocItem;
    const [state, dispatch] = useActionState(action, formInitialState);
    const { toast } = useToast();
    const formRef = React.useRef<HTMLFormElement>(null);
    const [nextId, setNextId] = React.useState('');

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
        if (isOpen && !itemToEdit) {
            getNextAdhocItemId().then(setNextId);
        }
    }, [isOpen, itemToEdit]);

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{itemToEdit ? 'Edit' : 'Create'} Consumable/Ad-hoc Item</DialogTitle>
                </DialogHeader>
                <form ref={formRef} action={dispatch} className="space-y-4">
                    <input type="hidden" name="id" value={itemToEdit?.id || nextId} />
                    
                    <div className="space-y-2">
                        <Label htmlFor="name">Item Name</Label>
                        <Input id="name" name="name" defaultValue={itemToEdit?.name} />
                        {state.errors?.find(e => e.path.includes('name')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('name'))?.message}</p>}
                    </div>
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label htmlFor="defaultCost">Default Cost</Label>
                            <Input id="defaultCost" name="defaultCost" type="number" step="0.01" defaultValue={itemToEdit?.defaultCost} />
                            {state.errors?.find(e => e.path.includes('defaultCost')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('defaultCost'))?.message}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="stock">Stock</Label>
                            <Input id="stock" name="stock" type="number" step="1" defaultValue={itemToEdit?.stock || 0} />
                            {state.errors?.find(e => e.path.includes('stock')) && <p className="text-red-500 text-xs">{state.errors.find(e => e.path.includes('stock'))?.message}</p>}
                        </div>
                    </div>

                    <DialogFooter>
                        <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
                        <Button type="submit">{itemToEdit ? 'Save Changes' : 'Create Item'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

interface AdhocItemPreferencesProps {
  adhocItems: AdhocItem[];
}

export function AdhocItemPreferences({ adhocItems }: AdhocItemPreferencesProps) {
  const [isAlertOpen, setIsAlertOpen] = React.useState(false);
  const [isFormOpen, setIsFormOpen] = React.useState(false);
  const [itemToAction, setItemToAction] = React.useState<AdhocItem | null>(null);
  const { toast } = useToast();

  const handleAddNew = () => {
    setItemToAction(null);
    setIsFormOpen(true);
  }

  const handleEdit = (item: AdhocItem) => {
    setItemToAction(item);
    setIsFormOpen(true);
  };

  const handleDelete = (item: AdhocItem) => {
    setItemToAction(item);
    setIsAlertOpen(true);
  };

  const confirmDelete = async () => {
    if (itemToAction) {
      const result = await deleteAdhocItem(itemToAction.id);
      if (result.message.includes('success')) {
        toast({ title: 'Success', description: result.message });
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
      setIsAlertOpen(false);
      setItemToAction(null);
    }
  };

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Consumable / Ad-hoc Items</CardTitle>
            <CardDescription>Manage a predefined list of consumable or ad-hoc costs.</CardDescription>
          </div>
          <Button onClick={handleAddNew}><PlusCircle className="h-4 w-4 mr-2" /> Add Item</Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Item Name</TableHead>
                        <TableHead>Default Cost</TableHead>
                        <TableHead>Stock</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {adhocItems.length > 0 ? (
                        adhocItems.map((item) => (
                            <TableRow key={item.id}>
                                <TableCell className="font-medium">{item.name}</TableCell>
                                <TableCell>{item.defaultCost}</TableCell>
                                 <TableCell>{item.stock || 0}</TableCell>
                                <TableCell className="text-right">
                                     <Button variant="ghost" size="icon" onClick={() => handleEdit(item)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" onClick={() => handleDelete(item)}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={4} className="h-24 text-center">
                                No ad-hoc items found.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      <AdhocItemFormDialog
        isOpen={isFormOpen}
        setIsOpen={setIsFormOpen}
        itemToEdit={itemToAction}
      />
      <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the 
                <span className="font-bold"> "{itemToAction?.name}"</span> item.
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
