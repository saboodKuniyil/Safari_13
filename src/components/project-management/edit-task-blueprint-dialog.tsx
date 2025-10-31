

'use client';

import * as React from 'react';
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
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { X } from 'lucide-react';
import { updateTaskBlueprint } from '@/app/settings/preferences/project-management/task-blueprints/actions';
import { useToast } from '@/hooks/use-toast';
import type { TaskBlueprint, BlueprintStatus, BlueprintTransition } from '@/lib/db';
import { Slider } from '../ui/slider';
import { getUsers, User } from '@/lib/db';
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';


const initialState = { message: '', errors: {} };

interface EditTaskBlueprintDialogProps {
    isOpen: boolean;
    setIsOpen: (open: boolean) => void;
    blueprintToEdit: TaskBlueprint;
}

export function EditTaskBlueprintDialog({ isOpen, setIsOpen, blueprintToEdit }: EditTaskBlueprintDialogProps) {
  const [state, dispatch] = useActionState(updateTaskBlueprint, initialState);
  const { toast } = useToast();
  
  const [statuses, setStatuses] = React.useState<Partial<BlueprintStatus>[]>([]);
  const [newStatusName, setNewStatusName] = React.useState('');
  const [users, setUsers] = React.useState<User[]>([]);

  React.useEffect(() => {
    if (blueprintToEdit) {
      setStatuses(blueprintToEdit.statuses || []);
    }
  }, [blueprintToEdit]);
  
  React.useEffect(() => {
    if (state.message) {
      if (state.errors && Object.keys(state.errors).length > 0) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        setIsOpen(false);
      }
    }
  }, [state, toast, setIsOpen]);

  React.useEffect(() => {
    if (isOpen) {
      getUsers().then(setUsers);
    }
  }, [isOpen]);
  
  const handleAddStatus = () => {
    if (newStatusName.trim() && !statuses.some(s => s.name === newStatusName.trim())) {
      setStatuses([...statuses, { id: newStatusName.trim().toLowerCase().replace(/\s/g, '-'), name: newStatusName.trim(), completionPercentage: 0, transitions: [] }]);
      setNewStatusName('');
    }
  };

  const handleRemoveStatus = (statusId: string) => {
    setStatuses(statuses.filter(status => status.id !== statusId));
  };
  
  const handleStatusChange = (index: number, field: keyof BlueprintStatus, value: any) => {
    const newStatuses = [...statuses];
    (newStatuses[index] as any)[field] = value;
    setStatuses(newStatuses);
  };
  
  const handleAddTransition = (fromStatusIndex: number, toStatusId: string) => {
      const newStatuses = [...statuses];
      const fromStatus = newStatuses[fromStatusIndex];
      const toStatus = statuses.find(s => s.id === toStatusId);
      if (fromStatus && toStatus && fromStatus.id) {
        if (!fromStatus.transitions) {
            fromStatus.transitions = [];
        }
        if (!fromStatus.transitions.some(t => t.toStatus === toStatus.id)) {
            fromStatus.transitions.push({
                id: `trans-${fromStatus.id}-to-${toStatus.id}`,
                name: `To ${toStatus.name}`,
                toStatus: toStatus.id!,
            });
            setStatuses(newStatuses);
        }
      }
  };
  
  const handleRemoveTransition = (fromStatusIndex: number, toStatusId: string) => {
    const newStatuses = [...statuses];
    const fromStatus = newStatuses[fromStatusIndex];
    if (fromStatus && fromStatus.transitions) {
        fromStatus.transitions = fromStatus.transitions.filter(t => t.toStatus !== toStatusId);
        setStatuses(newStatuses);
    }
  };


  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit Task Blueprint</DialogTitle>
          <DialogDescription>
            Update the details for the "{blueprintToEdit.name}" blueprint.
          </DialogDescription>
        </DialogHeader>
        <form action={(formData) => {
             formData.set('statuses', JSON.stringify(statuses));
             dispatch(formData);
        }} className="grid gap-4 py-4">
            <input type="hidden" name="id" value={blueprintToEdit.id} />
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="id-display" className="text-right">
              Blueprint ID
            </Label>
            <Input id="id-display" value={blueprintToEdit.id} readOnly className="col-span-3 bg-muted" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Name
            </Label>
            <Input id="name" name="name" className="col-span-3" defaultValue={blueprintToEdit.name} />
            {state.errors?.name && (
              <p className="col-span-4 text-red-500 text-xs text-right">{state.errors.name[0]}</p>
            )}
          </div>
          <div className="grid grid-cols-4 items-start gap-4">
            <Label className="text-right pt-2">
                Statuses
            </Label>
            <div className="col-span-3 space-y-2">
                <div className="flex gap-2">
                    <Input 
                        value={newStatusName}
                        onChange={(e) => setNewStatusName(e.target.value)}
                        placeholder="Add a new status name"
                         onKeyDown={(e) => {
                            if(e.key === 'Enter') {
                                e.preventDefault();
                                handleAddStatus();
                            }
                        }}
                    />
                    <Button type="button" onClick={handleAddStatus}>Add</Button>
                </div>
                <div className="space-y-4">
                    {statuses.map((status, index) => (
                        <div key={status.id || index} className="p-3 border rounded-md space-y-3">
                            <div className="grid grid-cols-[1fr_120px_1fr_auto] items-center gap-2">
                                <Input 
                                    value={status.name}
                                    onChange={(e) => handleStatusChange(index, 'name', e.target.value)}
                                />
                                <div className="flex items-center gap-2">
                                    <Slider
                                        value={[status.completionPercentage || 0]}
                                        onValueChange={(val) => handleStatusChange(index, 'completionPercentage', val[0])}
                                        max={100}
                                        step={1}
                                        className="w-20"
                                    />
                                    <span className="text-sm text-muted-foreground w-12 text-right">{status.completionPercentage || 0}%</span>
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" className="w-full justify-between">
                                            {status.assignee || 'Assignee (Optional)'}
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuRadioGroup
                                            value={status.assignee}
                                            onValueChange={(value) => handleStatusChange(index, 'assignee', value)}
                                        >
                                            <DropdownMenuRadioItem value="Unassigned">Unassigned</DropdownMenuRadioItem>
                                            {users.map(user => (
                                                <DropdownMenuRadioItem key={user.id} value={user.name}>{user.name}</DropdownMenuRadioItem>
                                            ))}
                                        </DropdownMenuRadioGroup>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveStatus(status.id!)}>
                                    <X className="h-4 w-4 text-destructive" />
                                </Button>
                            </div>
                             <div className="space-y-2">
                                <Label className="text-xs">Transitions To</Label>
                                <div className="flex flex-wrap items-center gap-2">
                                    {(status.transitions || []).map(t => (
                                        <Badge key={t.toStatus} variant="secondary">
                                            {statuses.find(s => s.id === t.toStatus)?.name || t.toStatus}
                                            <button type="button" onClick={() => handleRemoveTransition(index, t.toStatus)} className="ml-1 rounded-full hover:bg-muted-foreground/20 p-0.5">
                                                <X className="h-3 w-3" />
                                            </button>
                                        </Badge>
                                    ))}
                                    <Select onValueChange={(val) => handleAddTransition(index, val)}>
                                        <SelectTrigger className="h-7 w-auto px-2 border-dashed">
                                            <SelectValue placeholder="Add transition..." />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statuses.filter(s => s.id !== status.id).map(s => (
                                                <SelectItem key={s.id} value={s.id!}>
                                                    {s.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                {state.errors?.statuses && (
                    <p className="text-red-500 text-xs">{state.errors.statuses[0]}</p>
                )}
            </div>
          </div>
          
          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">Save Changes</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
