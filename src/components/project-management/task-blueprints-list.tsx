

'use client';

import * as React from 'react';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { AddTaskBlueprintDialog } from './add-task-blueprint-dialog';
import { Button } from '../ui/button';
import { Edit, PlusCircle, Trash2, ArrowRight } from 'lucide-react';
import { EditTaskBlueprintDialog } from './edit-task-blueprint-dialog';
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
import { useToast } from '@/hooks/use-toast';
import { deleteTaskBlueprint as deleteDbTaskBlueprint } from '@/app/settings/preferences/project-management/task-blueprints/actions';
import type { TaskBlueprint, BlueprintStatus, BlueprintTransition } from '@/lib/db';


interface TaskBlueprintsListProps {
  data: TaskBlueprint[];
}

export function TaskBlueprintsList({ data }: TaskBlueprintsListProps) {
  const [isEditDialogOpen, setIsEditDialogOpen] = React.useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = React.useState(false);
  const [selectedBlueprint, setSelectedBlueprint] = React.useState<TaskBlueprint | null>(null);
  const { toast } = useToast();

  const handleEdit = (blueprint: TaskBlueprint) => {
    setSelectedBlueprint(blueprint);
    setIsEditDialogOpen(true);
  };

  const handleDelete = (blueprint: TaskBlueprint) => {
    setSelectedBlueprint(blueprint);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (selectedBlueprint) {
      const result = await deleteDbTaskBlueprint(selectedBlueprint.id);
      if (result.message.includes('success')) {
        toast({ title: 'Success', description: result.message });
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
      setIsDeleteDialogOpen(false);
      setSelectedBlueprint(null);
    }
  };


  const columns: ColumnDef<TaskBlueprint>[] = [
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => <div>{row.getValue('id')}</div>,
    },
    {
      accessorKey: 'name',
      header: 'Name',
      cell: ({ row }) => <div className="font-medium">{row.getValue('name')}</div>,
    },
    {
      accessorKey: 'statuses',
      header: 'Workflow',
      cell: ({ row }) => (
          <div className="flex flex-wrap items-center gap-2">
              {row.original.statuses.map((status, index) => (
                  <React.Fragment key={status.id || status.name}>
                    <Badge variant="secondary">{status.name}</Badge>
                    {index < row.original.statuses.length -1 && <ArrowRight className="h-4 w-4 text-muted-foreground" />}
                  </React.Fragment>
              ))}
        </div>
      ),
    },
     {
      id: 'actions',
      cell: ({ row }) => {
        const blueprint = row.original;
        return (
          <div className="text-right">
             <Button variant="ghost" size="icon" onClick={() => handleEdit(blueprint)}>
                <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => handleDelete(blueprint)}>
                <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <>
    <Card>
        <CardHeader className="p-2">
            <CardTitle>Blueprints</CardTitle>
            <CardDescription>A list of all task blueprints in your organization.</CardDescription>
        </CardHeader>
        <CardContent className="p-2 pt-0">
            <div className="w-full">
            <div className="flex items-center justify-end py-2">
                <AddTaskBlueprintDialog />
            </div>
            <div className="rounded-md border">
                <Table>
                <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                        {headerGroup.headers.map((header) => {
                        return (
                            <TableHead key={header.id} className="p-2">
                            {header.isPlaceholder
                                ? null
                                : flexRender(
                                    header.column.columnDef.header,
                                    header.getContext()
                                )}
                            </TableHead>
                        );
                        })}
                    </TableRow>
                    ))}
                </TableHeader>
                <TableBody>
                    {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                        <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && 'selected'}
                        >
                        {row.getVisibleCells().map((cell) => (
                            <TableCell key={cell.id} className="p-2">
                            {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext()
                            )}
                            </TableCell>
                        ))}
                        </TableRow>
                    ))
                    ) : (
                    <TableRow>
                        <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center"
                        >
                        No results.
                        </TableCell>
                    </TableRow>
                    )}
                </TableBody>
                </Table>
            </div>
            </div>
        </CardContent>
    </Card>
     {selectedBlueprint && (
        <EditTaskBlueprintDialog
            isOpen={isEditDialogOpen}
            setIsOpen={setIsEditDialogOpen}
            blueprintToEdit={selectedBlueprint}
        />
     )}
     <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the 
                <span className="font-bold"> "{selectedBlueprint?.name}"</span> blueprint.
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
