
'use client';

import * as React from 'react';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Info, Mail, Phone, Building } from 'lucide-react';
import { createCustomerAction, getNextCustomerId } from '@/app/crm/customers/actions';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '../ui/textarea';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../ui/card';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const initialState = { message: '', errors: {} };

export function CreateCustomerForm() {
  const [state, dispatch] = useActionState(createCustomerAction, initialState);
  const [nextId, setNextId] = React.useState('');
  const { toast } = useToast();
  const formRef = React.useRef<HTMLFormElement>(null);
  const [customerType, setCustomerType] = React.useState('business');
  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [companyName, setCompanyName] = React.useState('');
  const [displayName, setDisplayName] = React.useState('');
  const [taxTreatment, setTaxTreatment] = React.useState('vat_not_registered');
  const router = useRouter();


  React.useEffect(() => {
    if (state.message) {
      if (state.errors && Object.keys(state.errors).length > 0) {
        toast({ variant: 'destructive', title: 'Error', description: state.message });
      } else {
        toast({ title: 'Success', description: state.message });
        formRef.current?.reset();
        router.push('/crm/customers');
      }
    }
  }, [state, toast, router]);

  React.useEffect(() => {
    getNextCustomerId().then(setNextId);
  }, []);
  
  React.useEffect(() => {
    if (customerType === 'business') {
        if (companyName) {
            setDisplayName(companyName);
        }
    } else {
        const name = [firstName, lastName].filter(Boolean).join(' ');
        if (name) {
            setDisplayName(name);
        }
    }
  }, [firstName, lastName, companyName, customerType]);


  return (
    <form ref={formRef} action={dispatch}>
      <Card>
        <CardHeader>
          <CardTitle>New Customer</CardTitle>
        </CardHeader>
        <CardContent>
            <input type="hidden" name="id" value={nextId} />
            <input type="hidden" name="status" value="active" />

              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                    <Label className="flex items-center">Customer Type <Info className="ml-1 h-3 w-3 text-muted-foreground" /></Label>
                    <RadioGroup name="customerType" value={customerType} onValueChange={setCustomerType} className="flex gap-4">
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="business" id="business" />
                        <Label htmlFor="business" className="font-normal">Business</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                        <RadioGroupItem value="individual" id="individual" />
                        <Label htmlFor="individual" className="font-normal">Individual</Label>
                    </div>
                    </RadioGroup>
                </div>

                {customerType === 'business' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                         <div className="space-y-2">
                            <Label htmlFor="companyName">Company Name*</Label>
                            <Input id="companyName" name="companyName" value={companyName} onChange={e => setCompanyName(e.target.value)} />
                             {state.errors?.companyName && <p className="text-red-500 text-xs">{state.errors.companyName[0]}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label>Primary Contact <Info className="inline-block ml-1 h-3 w-3 text-muted-foreground" /></Label>
                            <div className="flex gap-2">
                                <Select name="salutation">
                                    <SelectTrigger className="w-1/3"><SelectValue placeholder="Salutation" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Mr.">Mr.</SelectItem>
                                        <SelectItem value="Mrs.">Mrs.</SelectItem>
                                        <SelectItem value="Ms.">Ms.</SelectItem>
                                        <SelectItem value="Miss">Miss</SelectItem>
                                        <SelectItem value="Dr.">Dr.</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Input name="firstName" placeholder="First Name" value={firstName} onChange={e => setFirstName(e.target.value)} />
                                <Input name="lastName" placeholder="Last Name" value={lastName} onChange={e => setLastName(e.target.value)} />
                            </div>
                             {state.errors?.firstName && <p className="text-red-500 text-xs">{state.errors.firstName[0]}</p>}
                        </div>
                    </div>
                ) : (
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Primary Contact* <Info className="inline-block ml-1 h-3 w-3 text-muted-foreground" /></Label>
                            <div className="flex gap-2">
                                <Select name="salutation">
                                    <SelectTrigger className="w-1/3"><SelectValue placeholder="Salutation" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Mr.">Mr.</SelectItem>
                                        <SelectItem value="Mrs.">Mrs.</SelectItem>
                                        <SelectItem value="Ms.">Ms.</SelectItem>
                                        <SelectItem value="Miss">Miss</SelectItem>
                                        <SelectItem value="Dr.">Dr.</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Input name="firstName" placeholder="First Name" value={firstName} onChange={e => setFirstName(e.target.value)} />
                                <Input name="lastName" placeholder="Last Name" value={lastName} onChange={e => setLastName(e.target.value)} />
                            </div>
                             {state.errors?.firstName && <p className="text-red-500 text-xs">{state.errors.firstName[0]}</p>}
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="companyName">Company Name</Label>
                            <Input id="companyName" name="companyName" value={companyName} onChange={e => setCompanyName(e.target.value)} />
                             {state.errors?.companyName && <p className="text-red-500 text-xs">{state.errors.companyName[0]}</p>}
                        </div>
                    </div>
                )}
                

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="displayName">Customer Display Name*</Label>
                        <Input id="displayName" name="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                        {state.errors?.displayName && <p className="text-red-500 text-xs">{state.errors.displayName[0]}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label className="flex items-center">Email Address <Info className="ml-1 h-3 w-3 text-muted-foreground" /></Label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input id="email" name="email" type="email" className="pl-10" />
                            {state.errors?.email && <p className="text-red-500 text-xs">{state.errors.email[0]}</p>}
                        </div>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label className="flex items-center">Phone <Info className="ml-1 h-3 w-3 text-muted-foreground" /></Label>
                        <div className="flex gap-2">
                            <div className="relative flex-1">
                                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input name="workPhone" placeholder="Work Phone" className="pl-10" />
                            </div>
                            <div className="relative flex-1">
                                <Building className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input name="mobilePhone" placeholder="Mobile" className="pl-10" />
                            </div>
                        </div>
                    </div>
                </div>

                <Tabs defaultValue="other_details" className="w-full mt-4">
                    <TabsList>
                        <TabsTrigger value="other_details">Other Details</TabsTrigger>
                        <TabsTrigger value="address">Address</TabsTrigger>
                        <TabsTrigger value="contact_persons">Contact Persons</TabsTrigger>
                    </TabsList>
                    <TabsContent value="other_details" className="pt-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Tax Treatment</Label>
                                <RadioGroup name="taxTreatment" value={taxTreatment} onValueChange={setTaxTreatment} className="flex gap-4 pt-2">
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="vat_registered" id="vat_registered"/>
                                        <Label htmlFor="vat_registered" className="font-normal">VAT Registered</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="vat_not_registered" id="vat_not_registered"/>
                                        <Label htmlFor="vat_not_registered" className="font-normal">Not VAT Registered</Label>
                                    </div>
                                </RadioGroup>
                            </div>
                            {taxTreatment === 'vat_registered' && (
                                <div className="space-y-2">
                                    <Label htmlFor="trnNumber">TRN Number*</Label>
                                    <Input id="trnNumber" name="trnNumber" />
                                    {state.errors?.trnNumber && <p className="text-red-500 text-xs">{state.errors.trnNumber[0]}</p>}
                                </div>
                            )}
                            <div className="space-y-2">
                                <Label>Place of Supply</Label>
                                <Select name="placeOfSupply">
                                    <SelectTrigger><SelectValue placeholder="Select a region" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="abu_dhabi">Abu Dhabi</SelectItem>
                                        <SelectItem value="dubai">Dubai</SelectItem>
                                        <SelectItem value="sharjah">Sharjah</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Payment Terms</Label>
                                <Select name="paymentTerms">
                                    <SelectTrigger><SelectValue placeholder="Select Payment Terms" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="due_on_receipt">Due on Receipt</SelectItem>
                                        <SelectItem value="net_15">Net 15</SelectItem>
                                        <SelectItem value="net_30">Net 30</SelectItem>
                                        <SelectItem value="net_60">Net 60</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label>Opening Balance</Label>
                                <Input name="openingBalance" type="number" step="0.01" defaultValue="0" />
                            </div>
                        </div>
                    </TabsContent>
                    <TabsContent value="address" className="pt-4">
                        <div className="space-y-2">
                            <Label htmlFor="address">Address</Label>
                            <Textarea id="address" name="address" rows={4} />
                        </div>
                    </TabsContent>
                    <TabsContent value="contact_persons" className="pt-4">
                        <p className="text-muted-foreground">Manage additional contact persons here.</p>
                    </TabsContent>
                </Tabs>
              </div>
        </CardContent>
        <CardFooter className="justify-start border-t pt-6 gap-2">
            <Button type="submit">Save</Button>
            <Button variant="outline" asChild>
                <Link href="/crm/customers">
                    Cancel
                </Link>
            </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
