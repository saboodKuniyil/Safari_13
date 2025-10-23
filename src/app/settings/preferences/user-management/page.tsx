'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UsersList } from "@/components/settings/users-list";
import { RolesList } from "@/components/settings/roles-list";
import { getUsers, getUserRoles } from '@/lib/db';
import type { User, UserRole } from "@/lib/db";
import * as React from "react";
import { Users as UsersIcon, ShieldCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function UserManagementPage() {
    const [users, setUsers] = React.useState<User[]>([]);
    const [roles, setRoles] = React.useState<UserRole[]>([]);
    const [isLoading, setIsLoading] = React.useState(true);

    React.useEffect(() => {
        async function fetchData() {
            setIsLoading(true);
            const [usersData, rolesData] = await Promise.all([
                getUsers(),
                getUserRoles(),
            ]);
            setUsers(usersData);
            setRoles(rolesData);
            setIsLoading(false);
        }
        fetchData();
    }, []);

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
             <div className="flex items-center justify-between space-y-2">
                <h1 className="text-3xl font-bold tracking-tight font-headline">User Management</h1>
            </div>
             <Tabs defaultValue="users" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="users">
                        <UsersIcon className="mr-2 h-4 w-4" />
                        Users
                    </TabsTrigger>
                    <TabsTrigger value="roles">
                        <ShieldCheck className="mr-2 h-4 w-4" />
                        Roles & Permissions
                    </TabsTrigger>
                </TabsList>
                <TabsContent value="users">
                    {isLoading ? <Skeleton className="h-96 w-full" /> : <UsersList data={users} />}
                </TabsContent>
                <TabsContent value="roles">
                     {isLoading ? <Skeleton className="h-96 w-full" /> : <RolesList data={roles} />}
                </TabsContent>
            </Tabs>
        </main>
    );
}
