'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Printer } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { format, startOfMonth } from 'date-fns';
import { cn } from '@/lib/utils';
// Note: Actions and Print Layout for this report are not yet created.
// This is a placeholder UI.

export default function PurchaseSummaryPage() {
    const [date, setDate] = React.useState<DateRange | undefined>({
        from: startOfMonth(new Date()),
        to: new Date(),
    });
    const [isLoading, setIsLoading] = React.useState(false);

    return (
        <main className="flex-1 space-y-4 p-2 md:p-4 pt-4">
             <Card>
                <CardHeader>
                    <div className="flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                        <div>
                            <CardTitle>Purchase Summary Report</CardTitle>
                            <CardDescription>This report is not yet available.</CardDescription>
                        </div>
                        <div className="flex gap-2 items-center">
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button id="date" variant={"outline"} className={cn("w-[300px] justify-start text-left font-normal", !date && "text-muted-foreground")}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {date?.from ? (date.to ? (<>{format(date.from, "LLL dd, y")} - {format(date.to, "LLL dd, y")}</>) : (format(date.from, "LLL dd, y"))) : (<span>Pick a date</span>)}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0" align="end">
                                    <Calendar initialFocus mode="range" defaultMonth={date?.from} selected={date} onSelect={setDate} numberOfMonths={2} />
                                </PopoverContent>
                            </Popover>
                            <Button disabled>Generate Report</Button>
                            <Button variant="outline" size="icon" disabled>
                                <Printer className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="h-64 flex items-center justify-center text-muted-foreground">
                        <p>The Purchase Summary report will provide insights into your purchasing activities. Check back later for this feature!</p>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
