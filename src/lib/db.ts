

'use server';

import fs from 'fs/promises';
import path from 'path';
import type { Project } from '@/components/project-management/projects-list';
import type { Task } from '@/components/project-management/tasks-list';
import type { Issue } from '@/components/project-management/issues-list';
import type { Product } from '@/components/purchase/products-list';
import type { Currency } from '@/components/settings/currency-management';
import type { Quotation } from '@/components/sales/quotations-list';
import type { Attendance } from './payroll';

// All type definitions remain the same

export type BlueprintTransition = {
  id: string;
  name: string;
  toStatus: string;
  // Future properties: conditions, permissions
};

export type BlueprintStatus = {
  id: string;
  name: string;
  completionPercentage: number;
  assignee?: string;
  transitions: BlueprintTransition[];
};

export type TaskBlueprint = {
  id: string;
  name: string;
  statuses: BlueprintStatus[];
};

export type FixedAsset = {
    id: string;
    name: string;
    assetAccountId: string; // The specific asset account from the chart of accounts
    purchaseDate: string;
    purchaseCost: number;
    vendorId?: string;
    depreciationMethod: 'straight-line';
    usefulLife: number; // in years
    salvageValue: number;
    accumulatedDepreciation: number;
    bookValue: number;
    lastDepreciationDate?: string;
};

export type DepreciationEntry = {
    id: string;
    assetId: string;
    journalId: string;
    date: string;
    amount: number;
};


export type Employee = {
  id: string;
  name: string;
  positionId: string;
  phone: string;
  email?: string;
  gender: 'male' | 'female' | 'other';
  dateOfBirth?: string;
  address?: string;
  hireDate: string;
  workScheduleId: string;
  baseSalary: number;
  allowances: number;
  otherDeductions: number;
};

export type Position = {
  id: string;
  title: string;
  department: string;
  section: 'Administration' | 'Labour';
  baseSalary: number;
};

export type Department = {
    name: string;
};

export type User = {
    id: string;
    name: string;
    email: string;
    role: 'Admin' | 'Manager' | 'User';
    status: 'active' | 'inactive';
}

export type Permissions = {
  view_dashboard: boolean;
  manage_projects: boolean;
  manage_tasks: boolean;
  manage_purchase_module: boolean;
  manage_crm_module: boolean;
  manage_payroll_module: boolean;
  manage_settings: boolean;
  manage_users: boolean;
};

export type UserRole = {
  id: string;
  name: string;
  description: string;
  permissions: Permissions;
};

export type DashboardSettings = {
  showFinancialStats: boolean;
  showRevenueChart: boolean;
  showSalesAnalysis: boolean;
  showProjectManagementStats?: boolean;
  showCrmStats?: boolean;
  showPurchaseStats?: boolean;
};

export type CompanyProfile = {
  companyName: string;
  trnNumber: string;
  logoUrl: string;
  address: string;
  bankName: string;
  accountNumber: string;
  iban: string;
};

export type EnabledModules = {
    project_management: boolean;
    purchase: boolean;
    crm: boolean;
    payroll: boolean;
    user_management: boolean;
    sales: boolean;
    accounting: boolean;
    store: boolean;
    reports: boolean;
}

export type QuotationSettings = {
  termsAndConditions: string;
  bankName: string;
  accountNumber: string;
  iban: string;
  taxPercentage: number;
};

export type AccountingSettings = {
  defaultAccountsPayableId?: string;
  defaultAccountsReceivableId?: string;
  defaultSalesRevenueId?: string;
  defaultPurchaseAccountId?: string;
  defaultCashAccountId?: string;
  defaultDepreciationExpenseId?: string;
  defaultWagesPayableId?: string;
  defaultAdminSalaryExpenseId?: string;
  defaultLabourExpenseId?: string;
  defaultSalesDiscountId?: string;
  defaultPurchaseDiscountId?: string;
};

export type WorkHoursSettings = {
  id: string;
  name: string;
  dailyWorkingHours: number;
  weeklyHolidays: string[];
  monthlyLeaveDates?: string[];
  startTime: string;
  endTime: string;
  lunchHours: number;
};

export type EstimationItem = BudgetItem & {
    imageUrl?: string;
    description?: string;
    productId?: string;
    unit?: string;
};

export type EstimationTask = {
    id: string;
    title: string;
    description?: string;
    quantity: number;
    items: EstimationItem[];
    marginPercent?: number;
    marginAmount?: number;
};

export type Estimation = {
    id: string;
    title: string;
    customerId: string;
    customerName?: string;
    reference?: string;
    estimationDate: string;
    expiryDate?: string;
    salesperson?: string;
    estimationName?: string; // subject
    tasks: EstimationTask[]; // Changed from budgetItems
    subTotal: number;
    roundOff?: number;
    totalCost: number;
    customerNotes?: string;
    termsAndConditions?: string;
    subject?: string;
    status: 'draft' | 'approved' | 'converted' | 'sent' | 'rejected';
};


export type Vendor = {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    status: 'active' | 'inactive';
    companyName: string;
    salesPerson: string;
    trnNumber: string;
    vendorType: 'business' | 'individual';
    salutation?: string;
    firstName?: string;
    lastName?: string;
    displayName?: string;
    workPhone?: string;
    mobilePhone?: string;
    taxTreatment?: string;
    placeOfSupply?: string;
    paymentTerms?: string;
    openingBalance?: number;
};

export type Customer = {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    status: 'active' | 'inactive';
    companyName: string;
    salesPerson: string;
    trnNumber: string;
    customerType: 'business' | 'individual';
    salutation?: string;
    firstName?: string;
    lastName?: string;
    displayName: string;
    workPhone?: string;
    mobilePhone?: string;
    taxTreatment?: string;
    placeOfSupply?: string;
    paymentTerms?: string;
    openingBalance?: number;
};

export type Account = {
    id: string;
    name: string;
    type: 'Fixed Assets' | 'Current Assets' | 'Bank' | 'Cash' | 'Long term liabilities' | 'Current Liability' | 'Equity' | 'Income' | 'Indirect income' | 'Expense' | 'Cost of Goods Sold' | string;
    description: string;
    balance: number;
    bankName?: string;
    accountNumber?: string;
    iban?: string;
};

export type JournalEntry = {
    accountId: string;
    debit?: number;
    credit?: number;
};

export type Journal = {
    id: string;
    date: string;
    notes: string;
    entries: JournalEntry[];
    type: 'manual' | 'sales' | 'purchase' | 'expense' | 'asset_purchase' | 'depreciation' | 'payroll' | 'sales_receipt' | 'purchase_payment';
    relatedDocumentId?: string;
};

export type Expense = {
    id: string;
    type: 'direct' | 'indirect';
    taskId?: string;
    description: string;
    amount: number;
    date: string;
    notes?: string;
};

export type SalesOrderItem = {
  id: string;
  name: string;
  title: string;
  description?: string;
  quantity: number;
  rate: number;
  type: 'product' | 'adhoc';
  total: number;
  isTaskCreated?: boolean;
};

export type QuotationItem = SalesOrderItem;

export type SalesOrder = {
    id: string;
    quotationId: string;
    title: string;
    items: SalesOrderItem[];
    totalCost: number;
    status: 'open' | 'in-progress' | 'fulfilled' | 'canceled' | 'in-production';
    customer: string;
    createdDate: string;
    orderDate: string;
    completionDate?: string;
};

export type AppliedInvoice = {
    invoiceId: string;
    amount: number;
    discount?: number;
}

export type Payment = {
    id: string;
    customerId: string;
    paymentDate: string;
    paymentMethod: string;
    depositAccountId: string;
    amount: number;
    invoices: AppliedInvoice[];
    notes?: string;
};

export type InvoiceItem = {
  id: string;
  name: string;
  title: string;
  description?: string;
  quantity: number;
  rate: number;
  type: 'product' | 'adhoc';
  total: number;
};

export type Invoice = {
  id: string;
  salesOrderId: string;
  title: string;
  items: InvoiceItem[];
  totalAmount: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'partially-paid';
  customer: string;
  invoiceDate: string;
  dueDate: string;
};

export type DespatchItem = {
    productId: string;
    quantity: number;
    cost: number;
    name: string;
    unit: string;
}

export type Despatch = {
    id: string;
    taskId: string;
    salesOrderId?: string;
    items: DespatchItem[];
    despatchDate: string;
    totalCost: number;
    notes?: string;
}

export type BudgetItem = {
    id: string;
    name: string;
    quantity: number;
    cost: number;
    type: 'product' | 'labor' | 'expense' | 'consumable';
};

export type BillOfMaterialItem = {
    id: string;
    productId: string;
    name: string;
    quantity: number;
    cost: number;
    unit: string;
    type: 'product' | 'consumable' | 'expense';
};

export type BillOfServiceItem = {
    id: string;
    productId: string;
    name: string;
    quantity: number;
    cost: number;
    unit: string;
    type: 'labor' | 'expense';
};

export type Subcategory = {
    name: string;
    abbreviation: string;
};

export type Unit = {
  id: string;
  name: string;
  abbreviation: string;
  factor: number; // Factor to convert to base unit
  isBaseUnit?: boolean;
  parentUnit?: string;
  conversionFactor?: number;
};

export type UnitOfMeasure = {
  id: string;
  name: string; // e.g., "Length", "Weight", "Count"
  baseUnit: string; // Abbreviation of the base unit, e.g., "m", "kg", "pcs"
  units: Unit[];
};

export type ProductCategory = {
  name: string;
  abbreviation: string;
  productType: 'Raw Material' | 'Consumables' | 'Finished Good' | 'Service';
  subcategories: Subcategory[];
};

export type PurchaseOrderItem = {
    productId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    unit: string;
};

export type PurchaseOrder = {
    id: string;
    vendorId: string;
    orderDate: string;
    expectedDeliveryDate: string;
    items: PurchaseOrderItem[];
    totalAmount: number;
    status: 'draft' | 'approved' | 'ordered' | 'partially-received' | 'received' | 'canceled';
    notes?: string;
};

export type BillItem = {
  productId: string;
  name: string; // Keep name for display purposes even if product is deleted
  quantity: number;
  unitPrice: number;
  unit: string;
};

export type Bill = {
  id: string;
  vendorId: string;
  billDate: string;
  dueDate: string;
  items: BillItem[];
  totalAmount: number;
  status: 'draft' | 'pending-verification' | 'verified' | 'partially-paid' | 'paid' | 'void' | 'partially-received';
  purchaseOrderId?: string;
  notes?: string;
};

export type AppliedBill = {
    billId: string;
    amount: number;
    discount?: number;
};

export type PurchasePayment = {
    id: string;
    vendorId: string;
    paymentDate: string;
    paymentMethod: string;
    paidFromAccountId: string;
    amount: number;
    bills: AppliedBill[];
    notes?: string;
};

export type AdhocItem = {
  id: string;
  name: string;
  defaultCost: number;
  stock?: number;
};

export type StockTransaction = {
  date: Date;
  type: 'Purchase' | 'Sale' | 'Despatch';
  documentId: string;
  quantityIn: number;
  quantityOut: number;
  unit: string;
  value: number;
};

export type LastPurchase = {
  unitPrice: number;
};

export type GoodsReceivedNoteItem = {
  productId: string;
  name: string;
  billedQuantity: number;
  receivedQuantity: number;
  unit: string;
};

export type GoodsReceivedNote = {
    id: string;
    billId: string;
    grnDate: string;
    items: GoodsReceivedNoteItem[];
    notes?: string;
};

// Consolidated Database Structure
type ProjectManagementDb = {
    projects: Project[];
    tasks: Task[];
    issues: Issue[];
    taskBlueprints: TaskBlueprint[];
};

type PurchaseDb = {
    products: Product[];
    productCategories: ProductCategory[];
    vendors: Vendor[];
    purchaseOrders: PurchaseOrder[];
    bills: Bill[];
    payments: PurchasePayment[];
    adhocItems: AdhocItem[];
    units: UnitOfMeasure[];
};

type SalesDb = {
    estimations: Estimation[];
    quotations: Quotation[];
    salesOrders: SalesOrder[];
    payments: Payment[];
    invoices: Invoice[];
};

type CrmDb = {
    customers: Customer[];
};

type PayrollDb = {
    employees: Employee[];
    positions: Position[];
};

type AccountingDb = {
    accounts: Account[];
    journals: Journal[];
    expenses: Expense[];
    fixedAssets: FixedAsset[];
    depreciationEntries: DepreciationEntry[];
};

type StoreDb = {
    despatches: Despatch[];
    goodsReceivedNotes: GoodsReceivedNote[];
};

type AttendanceDb = {
  attendance: Attendance[];
};

type Database = {
    projectManagement: ProjectManagementDb;
    purchase: PurchaseDb;
    sales: SalesDb;
    crm: CrmDb;
    payroll: PayrollDb;
    accounting: AccountingDb;
    store: StoreDb;
    attendance: AttendanceDb;
};

// Default Database State
const defaultDb: Database = {
    projectManagement: { projects: [], tasks: [], issues: [], taskBlueprints: [] },
    purchase: { products: [], productCategories: [], vendors: [], purchaseOrders: [], bills: [], payments: [], adhocItems: [], units: [] },
    sales: { estimations: [], quotations: [], salesOrders: [], payments: [], invoices: [] },
    crm: { customers: [] },
    payroll: { employees: [], positions: [] },
    accounting: { accounts: [], journals: [], expenses: [], fixedAssets: [], depreciationEntries: [] },
    store: { despatches: [], goodsReceivedNotes: [] },
    attendance: { attendance: [] },
};

type SettingsDb = {
    appSettings: AppSettings;
    currencies: Currency[];
    companyProfile: CompanyProfile;
    users: User[];
    userRoles: UserRole[];
    workHoursPreferences: WorkHoursSettings[];
    departments: Department[];
    projectManagement: {
        taskBlueprints: TaskBlueprint[];
    };
    purchase: {
        productCategories: ProductCategory[];
    };
    payroll: {
        positions: Position[];
    };
};

const defaultSettings: SettingsDb = {
    appSettings: {
        currency: 'USD',
        dashboard: {
            showFinancialStats: true, showRevenueChart: true, showSalesAnalysis: true,
            showProjectManagementStats: true, showCrmStats: true, showPurchaseStats: true,
        },
        enabled_modules: {
            project_management: true, purchase: true, crm: true, payroll: true,
            user_management: true, sales: true, accounting: true, store: true, reports: true,
        },
        quotationSettings: {
            termsAndConditions: "1. Payment to be made within 30 days of the invoice date.\\n2. This quotation is valid for 15 days.",
            bankName: "Default Bank", accountNumber: "0000-0000-0000-0000",
            iban: "AE000000000000000000000", taxPercentage: 5,
        },
        accountingSettings: {
            defaultAccountsPayableId: 'CU-LIA-2001',
            defaultAccountsReceivableId: 'CU-ASS-1002',
            defaultSalesRevenueId: 'INC-4001',
            defaultPurchaseAccountId: 'COGS-5001',
            defaultCashAccountId: 'CU-ASS-1004',
            defaultDepreciationExpenseId: 'EXP-6004',
            defaultWagesPayableId: 'CU-LIA-2002',
            defaultAdminSalaryExpenseId: 'EXP-6002',
            defaultLabourExpenseId: 'COGS-5002',
            defaultSalesDiscountId: 'INC-4003',
            defaultPurchaseDiscountId: 'COGS-5003',
        },
        defaultWorkHoursPreferenceId: 'whp-default',
    },
    currencies: [],
    companyProfile: { companyName: "", trnNumber: "", logoUrl: "", address: "", bankName: "", accountNumber: "", iban: "" },
    users: [],
    userRoles: [],
    workHoursPreferences: [{
        id: 'whp-default', name: 'Default Schedule', dailyWorkingHours: 8,
        weeklyHolidays: ['saturday', 'sunday'], monthlyLeaveDates: [],
        startTime: '09:00', endTime: '18:00', lunchHours: 1,
    }],
    departments: [{name: "Administration"}, {name: "Finance"}, {name: "Human Resources"}, {name: "IT"}, {name: "Labour"}, {name: "Management"}, {name: "Operations"}, {name: "Sales"}, {name: "Marketing"}],
    projectManagement: { taskBlueprints: [] },
    purchase: { productCategories: [] },
    payroll: { positions: [] },
};

const dbDirectory = path.join(process.cwd(), 'src', 'lib');
const dbPath = path.join(dbDirectory, 'db.json');
const settingsPath = path.join(dbDirectory, 'settings.json');

const isObject = (item: any): item is object => {
  return (item && typeof item === 'object' && !Array.isArray(item));
};

async function readDb(): Promise<Database> {
  try {
    const data = await fs.readFile(dbPath, 'utf-8');
    const diskData = JSON.parse(data);
    return { ...defaultDb, ...diskData };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      await writeDb(defaultDb);
      return defaultDb;
    }
    console.error("Error reading database file, returning default DB:", error);
    return defaultDb;
  }
}

async function readSettings(): Promise<SettingsDb> {
  try {
    const data = await fs.readFile(settingsPath, 'utf-8');
    const diskData = JSON.parse(data);
    return { ...defaultSettings, ...diskData };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      await writeSettings(defaultSettings);
      return defaultSettings;
    }
    console.error("Error reading settings file, returning default settings:", error);
    return defaultSettings;
  }
}

async function writeDb(data: Database): Promise<void> {
    await fs.writeFile(dbPath, JSON.stringify(data, null, 2), 'utf-8');
}

async function writeSettings(data: SettingsDb): Promise<void> {
    await fs.writeFile(settingsPath, JSON.stringify(data, null, 2), 'utf-8');
}


// Refactored Data Access Functions

// Project Management
export async function getProjects(): Promise<Project[]> {
    const db = await readDb();
    return db.projectManagement.projects;
}

export async function getProjectById(id: string): Promise<Project | undefined> {
    const db = await readDb();
    return db.projectManagement.projects.find(p => p.id === id);
}

export async function createProject(newProject: Project): Promise<void> {
    const db = await readDb();
    db.projectManagement.projects.push(newProject);
    await writeDb(db);
}

export async function updateProject(updatedProject: Project): Promise<void> {
    const db = await readDb();
    const index = db.projectManagement.projects.findIndex(p => p.id === updatedProject.id);
    if (index !== -1) {
      db.projectManagement.projects[index] = updatedProject;
      await writeDb(db);
    } else {
      throw new Error(`Project with id ${'${updatedProject.id}'} not found.`);
    }
}

export async function deleteProject(projectId: string): Promise<void> {
    const db = await readDb();
    const index = db.projectManagement.projects.findIndex(p => p.id === projectId);
    if (index !== -1) {
      db.projectManagement.projects.splice(index, 1);
      db.projectManagement.tasks = db.projectManagement.tasks.filter(t => t.projectId !== projectId);
      await writeDb(db);
    } else {
      throw new Error(`Project with id ${'${projectId}'} not found.`);
    }
}

export async function getTasks(): Promise<Task[]> {
    const db = await readDb();
    return db.projectManagement.tasks;
}

export async function getTaskById(id: string): Promise<Task | undefined> {
    const db = await readDb();
    return db.projectManagement.tasks.find(t => t.id === id);
}

export async function getTasksByProjectId(projectId: string): Promise<Task[]> {
    const db = await readDb();
    return db.projectManagement.tasks.filter(t => t.projectId === projectId);
}

export async function createTask(newTask: Task): Promise<void> {
    const db = await readDb();
    db.projectManagement.tasks.push(newTask);
    await writeDb(db);
}

export async function updateTask(updatedTask: Partial<Task> & { id: string }): Promise<void> {
    const db = await readDb();
    const index = db.projectManagement.tasks.findIndex(t => t.id === updatedTask.id);
    if (index !== -1) {
      db.projectManagement.tasks[index] = { ...db.projectManagement.tasks[index], ...updatedTask };
      await writeDb(db);
    } else {
      throw new Error(`Task with id ${'${updatedTask.id}'} not found.`);
    }
}

export async function deleteTask(taskId: string): Promise<void> {
    const db = await readDb();
    const index = db.projectManagement.tasks.findIndex(t => t.id === taskId);
    if (index !== -1) {
      db.projectManagement.tasks.splice(index, 1);
      db.projectManagement.issues = db.projectManagement.issues.filter(i => i.taskId !== taskId);
      await writeDb(db);
    } else {
      throw new Error(`Task with id ${'${taskId}'} not found.`);
    }
}

export async function getIssues(): Promise<Issue[]> {
    const db = await readDb();
    return db.projectManagement.issues;
}

export async function getIssueById(id: string): Promise<Issue | undefined> {
    const db = await readDb();
    return db.projectManagement.issues.find(i => i.id === id);
}

export async function getIssuesByTaskId(taskId: string): Promise<Issue[]> {
    const db = await readDb();
    return db.projectManagement.issues.filter(i => i.taskId === taskId);
}

export async function createIssue(newIssue: Issue): Promise<void> {
    const db = await readDb();
    db.projectManagement.issues.push(newIssue);
    await writeDb(db);
}

export async function getTaskBlueprints(): Promise<TaskBlueprint[]> {
    const db = await readSettings();
    return db.projectManagement.taskBlueprints;
}

export async function createTaskBlueprint(newBlueprint: TaskBlueprint): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.projectManagement.taskBlueprints.push(newBlueprint);
    await writeSettings(settingsDb);
}

export async function updateTaskBlueprint(updatedBlueprint: TaskBlueprint): Promise<void> {
    const settingsDb = await readSettings();
    const index = settingsDb.projectManagement.taskBlueprints.findIndex(bp => bp.id === updatedBlueprint.id);
    if (index !== -1) {
        settingsDb.projectManagement.taskBlueprints[index] = updatedBlueprint;
        await writeSettings(settingsDb);
    } else {
        throw new Error(`Blueprint with id ${'${updatedBlueprint.id}'} not found.`);
    }
}

export async function deleteTaskBlueprint(blueprintId: string): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.projectManagement.taskBlueprints = settingsDb.projectManagement.taskBlueprints.filter(bp => bp.id !== blueprintId);
    await writeSettings(settingsDb);
}


// Purchase
export async function getProducts(): Promise<Product[]> {
    const db = await readDb();
    return db.purchase.products;
}

export async function getProductById(id: string): Promise<Product | undefined> {
    const db = await readDb();
    return db.purchase.products.find(p => p.id === id);
}

export async function createProduct(newProduct: Product): Promise<void> {
    const db = await readDb();
    db.purchase.products.push(newProduct);
    await writeDb(db);
}

export async function updateProduct(updatedProduct: Product): Promise<void> {
    const db = await readDb();
    const index = db.purchase.products.findIndex(p => p.id === updatedProduct.id);
    if (index !== -1) {
      db.purchase.products[index] = updatedProduct;
      await writeDb(db);
    } else {
      throw new Error(`Product with id ${'${updatedProduct.id}'} not found.`);
    }
}

export async function deleteProduct(productId: string): Promise<void> {
    const db = await readDb();
    db.purchase.products = db.purchase.products.filter(p => p.id !== productId);
    await writeDb(db);
}


export async function updateProductStock(productId: string, quantityChange: number, unit: string): Promise<void> {
    const db = await readDb();
    const uoms = db.purchase.units;
    
    const getConversionFactor = (unitName: string, baseUnitName: string): number => {
        if (unitName === baseUnitName) return 1;
        const uomGroup = uoms.find(uom => uom.baseUnit === baseUnitName);
        if (!uomGroup) return 1;
        const unitDetails = uomGroup.units.find((u: Unit) => u.name === unitName || u.abbreviation === unitName);
        return unitDetails?.factor || 1;
    };

    const index = db.purchase.products.findIndex(p => p.id === productId);
    if (index !== -1) {
        const product = db.purchase.products[index];
        const baseUnit = product.unit; // Assuming product.unit is the base unit for stock keeping
        
        const conversionFactor = getConversionFactor(unit, baseUnit);
        const changeInBaseUnit = quantityChange * conversionFactor;
        
        product.stock = (product.stock || 0) + changeInBaseUnit;
        await writeDb(db);
    } else {
        const adhocIndex = db.purchase.adhocItems.findIndex(item => item.id === productId);
        if (adhocIndex !== -1) {
            db.purchase.adhocItems[adhocIndex].stock = (db.purchase.adhocItems[adhocIndex].stock || 0) + quantityChange;
            await writeDb(db);
        } else {
            console.warn(`Product or item with id ${'${productId}'} not found for stock update.`);
        }
    }
}


export async function getPurchaseOrders(): Promise<PurchaseOrder[]> {
    const db = await readDb();
    return db.purchase.purchaseOrders;
}

export async function getPurchaseOrderById(id: string): Promise<PurchaseOrder | undefined> {
  const db = await readDb();
  return db.purchase.purchaseOrders.find(po => po.id === id);
}

export async function createPurchaseOrder(newOrder: PurchaseOrder): Promise<void> {
    const db = await readDb();
    db.purchase.purchaseOrders.push(newOrder);
    await writeDb(db);
}

export async function updatePurchaseOrder(updatedOrder: PurchaseOrder): Promise<void> {
    const db = await readDb();
    const index = db.purchase.purchaseOrders.findIndex(p => p.id === updatedOrder.id);
    if (index !== -1) {
        db.purchase.purchaseOrders[index] = updatedOrder;
        await writeDb(db);
    } else {
        throw new Error(`Purchase Order with id ${'${updatedOrder.id}'} not found.`);
    }
}

export async function deletePurchaseOrder(orderId: string): Promise<void> {
    const db = await readDb();
    db.purchase.purchaseOrders = db.purchase.purchaseOrders.filter(p => p.id !== orderId);
    await writeDb(db);
}


export async function getBills(): Promise<Bill[]> {
    const db = await readDb();
    return db.purchase.bills || [];
}

export async function getBillById(id: string): Promise<Bill | undefined> {
    const db = await readDb();
    return db.purchase.bills?.find(b => b.id === id);
}

export async function createBill(newBill: Bill): Promise<void> {
    const db = await readDb();
    if (!db.purchase.bills) {
        db.purchase.bills = [];
    }
    db.purchase.bills.push(newBill);
    await writeDb(db);
}

export async function updateBill(updatedBill: Bill): Promise<void> {
    const db = await readDb();
    const index = db.purchase.bills.findIndex(b => b.id === updatedBill.id);
    if (index !== -1) {
      db.purchase.bills[index] = updatedBill;
      await writeDb(db);
    } else {
      throw new Error(`Bill with id ${'${updatedBill.id}'} not found.`);
    }
}

export async function deleteBill(billId: string): Promise<void> {
    const db = await readDb();
    db.purchase.bills = db.purchase.bills.filter(b => b.id !== billId);
    await writeDb(db);
}

export async function getPurchasePayments(): Promise<PurchasePayment[]> {
    const db = await readDb();
    return db.purchase.payments || [];
}

export async function createPurchasePayment(newPayment: PurchasePayment): Promise<void> {
    const db = await readDb();
    if (!db.purchase.payments) {
        db.purchase.payments = [];
    }
    db.purchase.payments.push(newPayment);
    await writeDb(db);
}

export async function getProductCategories(): Promise<ProductCategory[]> {
    const settingsDb = await readSettings();
    return settingsDb.purchase.productCategories;
}

export async function createProductCategory(newCategory: any): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.purchase.productCategories.push(newCategory);
    await writeSettings(settingsDb);
}

export async function updateProductCategory(originalName: string, updatedCategory: any): Promise<void> {
    const settingsDb = await readSettings();
    const index = settingsDb.purchase.productCategories.findIndex((c: any) => c.name === originalName);
    if (index !== -1) {
        settingsDb.purchase.productCategories[index] = updatedCategory;
        await writeSettings(settingsDb);
    } else {
        throw new Error(`Category with name ${'${originalName}'} not found.`);
    }
}

export async function deleteProductCategory(categoryName: string): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.purchase.productCategories = settingsDb.purchase.productCategories.filter((c: any) => c.name !== categoryName);
    await writeSettings(settingsDb);
}

export async function getAdhocItems(): Promise<AdhocItem[]> {
    const db = await readDb();
    return db.purchase.adhocItems || [];
}

export async function createAdhocItem(newItem: AdhocItem): Promise<void> {
    const db = await readDb();
    if (!db.purchase.adhocItems) {
        db.purchase.adhocItems = [];
    }
    db.purchase.adhocItems.push(newItem);
    await writeDb(db);
}

export async function updateAdhocItem(updatedItem: AdhocItem): Promise<void> {
    const db = await readDb();
    const index = db.purchase.adhocItems.findIndex(item => item.id === updatedItem.id);
    if (index !== -1) {
        db.purchase.adhocItems[index] = updatedItem;
        await writeDb(db);
    } else {
        throw new Error(`Ad-hoc item with id ${'${updatedItem.id}'} not found.`);
    }
}

export async function deleteAdhocItem(itemId: string): Promise<void> {
    const db = await readDb();
    db.purchase.adhocItems = db.purchase.adhocItems.filter(item => item.id !== itemId);
    await writeDb(db);
}


// Settings
export async function getCurrencies(): Promise<Currency[]> {
    const db = await readSettings();
    return db.currencies;
}

export async function createCurrency(newCurrency: Currency): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.currencies.push(newCurrency);
    await writeSettings(settingsDb);
}

export async function updateCurrency(originalCode: string, updatedCurrency: Currency): Promise<void> {
    const settingsDb = await readSettings();
    const index = settingsDb.currencies.findIndex(c => c.code === originalCode);
    if (index !== -1) {
        settingsDb.currencies[index] = updatedCurrency;
        await writeSettings(settingsDb);
    } else {
        throw new Error(`Currency with code ${'${originalCode}'} not found.`);
    }
}

export async function deleteCurrency(currencyCode: string): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.currencies = settingsDb.currencies.filter(c => c.code !== currencyCode);
    await writeSettings(settingsDb);
}

export async function getAppSettings(): Promise<AppSettings> {
    const db = await readSettings();
    return db.appSettings;
}

export async function updateAppSettings(newSettings: Partial<AppSettings>): Promise<{ message: string; }> {
    try {
        const settingsDb = await readSettings();
        settingsDb.appSettings = { ...settingsDb.appSettings, ...newSettings };
        await writeSettings(settingsDb);
        return { message: 'Settings updated successfully.' };
    } catch (error) {
        console.error('Database error:', error);
        return { message: 'Failed to update settings.' };
    }
}

export async function getCompanyProfile(): Promise<CompanyProfile> {
    const db = await readSettings();
    return db.companyProfile;
}

export async function updateCompanyProfile(newProfileData: Partial<CompanyProfile>): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.companyProfile = { ...(settingsDb.companyProfile || {}), ...newProfileData };
    await writeSettings(settingsDb);
}

export async function getUsers(): Promise<User[]> {
    const db = await readSettings();
    return db.users;
}

export async function createUser(newUser: User): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.users.push(newUser);
    await writeSettings(settingsDb);
}

export async function updateUser(updatedUser: User): Promise<void> {
    const settingsDb = await readSettings();
    const index = settingsDb.users.findIndex(u => u.id === updatedUser.id);
    if (index !== -1) {
        settingsDb.users[index] = updatedUser;
        await writeSettings(settingsDb);
    } else {
        throw new Error(`User with id ${'${updatedUser.id}'} not found.`);
    }
}

export async function deleteUser(userId: string): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.users = settingsDb.users.filter(u => u.id !== userId);
    await writeSettings(settingsDb);
}

export async function getUserRoles(): Promise<UserRole[]> {
    const db = await readSettings();
    return db.userRoles;
}

export async function updateUserRole(updatedRole: Omit<UserRole, 'id'> & { id: string }): Promise<void> {
    const settingsDb = await readSettings();
    const index = settingsDb.userRoles.findIndex(r => r.id === updatedRole.id);
    if (index !== -1) {
        settingsDb.userRoles[index] = { ...settingsDb.userRoles[index], ...updatedRole };
        await writeSettings(settingsDb);
    } else {
        throw new Error(`Role with id ${'${updatedRole.id}'} not found.`);
    }
}

export async function getWorkHoursPreferences(): Promise<WorkHoursSettings[]> {
    const db = await readSettings();
    return db.workHoursPreferences;
}

export async function createWorkHoursPreference(newPreference: WorkHoursSettings): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.workHoursPreferences.push(newPreference);
    await writeSettings(settingsDb);
}

export async function updateWorkHoursPreference(updatedPreference: WorkHoursSettings): Promise<void> {
    const settingsDb = await readSettings();
    const index = settingsDb.workHoursPreferences.findIndex(p => p.id === updatedPreference.id);
    if (index !== -1) {
        settingsDb.workHoursPreferences[index] = updatedPreference;
        await writeSettings(settingsDb);
    } else {
        throw new Error(`Work hours preference with id ${'${updatedPreference.id}'} not found.`);
    }
}

export async function deleteWorkHoursPreference(id: string): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.workHoursPreferences = settingsDb.workHoursPreferences.filter(p => p.id !== id);
    await writeSettings(settingsDb);
}

export async function setDefaultWorkHoursPreference(id: string): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.appSettings.defaultWorkHoursPreferenceId = id;
    await writeSettings(settingsDb);
}

export async function getDepartments(): Promise<Department[]> {
    const db = await readSettings();
    return db.departments;
}

export async function createDepartment(newDepartment: Department): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.departments.push(newDepartment);
    await writeSettings(settingsDb);
}

export async function deleteDepartment(departmentName: string): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.departments = settingsDb.departments.filter(d => d.name !== departmentName);
    await writeSettings(settingsDb);
}

// Payroll
export async function getEmployees(): Promise<Employee[]> {
    const db = await readDb();
    return db.payroll.employees;
}

export async function createEmployee(newEmployee: Employee): Promise<void> {
    const db = await readDb();
    db.payroll.employees.push(newEmployee);
    await writeDb(db);
}

export async function updateEmployee(updatedEmployee: Employee): Promise<void> {
    const db = await readDb();
    const index = db.payroll.employees.findIndex(e => e.id === updatedEmployee.id);
    if (index !== -1) {
        db.payroll.employees[index] = updatedEmployee;
        await writeDb(db);
    } else {
        throw new Error(`Employee with id ${'${updatedEmployee.id}'} not found.`);
    }
}

export async function deleteEmployee(employeeId: string): Promise<void> {
    const db = await readDb();
    db.payroll.employees = db.payroll.employees.filter(e => e.id !== employeeId);
    await writeDb(db);
}

export async function getPositions(): Promise<Position[]> {
    const settingsDb = await readSettings();
    return settingsDb.payroll.positions;
}

export async function createPosition(newPosition: Position): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.payroll.positions.push(newPosition);
    await writeSettings(settingsDb);
}

export async function updatePosition(updatedPosition: Position): Promise<void> {
    const settingsDb = await readSettings();
    const index = settingsDb.payroll.positions.findIndex(p => p.id === updatedPosition.id);
    if (index !== -1) {
        settingsDb.payroll.positions[index] = updatedPosition;
        await writeSettings(settingsDb);
    } else {
        throw new Error(`Position with id ${'${updatedPosition.id}'} not found.`);
    }
}

export async function deletePosition(positionId: string): Promise<void> {
    const settingsDb = await readSettings();
    settingsDb.payroll.positions = settingsDb.payroll.positions.filter(p => p.id !== positionId);
    await writeSettings(settingsDb);
}

// CRM
export async function getCustomers(): Promise<Customer[]> {
    const db = await readDb();
    return db.crm.customers;
}

export async function getCustomerById(id: string): Promise<Customer | undefined> {
    const db = await readDb();
    return db.crm.customers.find(c => c.id === id);
}

export async function createCustomer(newCustomer: Customer): Promise<void> {
    const db = await readDb();
    db.crm.customers.push(newCustomer);
    await writeDb(db);
}

export async function updateCustomer(updatedCustomer: Customer): Promise<void> {
    const db = await readDb();
    const index = db.crm.customers.findIndex(c => c.id === updatedCustomer.id);
    if (index !== -1) {
        db.crm.customers[index] = updatedCustomer;
        await writeDb(db);
    } else {
        throw new Error(`Customer with id ${'${updatedCustomer.id}'} not found.`);
    }
}

export async function deleteCustomer(customerId: string): Promise<void> {
    const db = await readDb();
    db.crm.customers = db.crm.customers.filter(c => c.id !== customerId);
    await writeDb(db);
}

// Sales
export async function getEstimations(): Promise<Estimation[]> {
    const db = await readDb();
    return db.sales.estimations;
}

export async function getEstimationById(id: string): Promise<Estimation | undefined> {
    const db = await readDb();
    return db.sales.estimations.find(e => e.id === id);
}

export async function createEstimation(newEstimation: Estimation): Promise<void> {
    const db = await readDb();
    db.sales.estimations.push(newEstimation);
    await writeDb(db);
}

export async function updateEstimation(updatedEstimation: Estimation): Promise<void> {
    const db = await readDb();
    const index = db.sales.estimations.findIndex(e => e.id === updatedEstimation.id);
    if (index !== -1) {
        db.sales.estimations[index] = updatedEstimation;
        await writeDb(db);
    } else {
        throw new Error(`Estimation with id ${'${updatedEstimation.id}'} not found.`);
    }
}

export async function deleteEstimation(estimationId: string): Promise<void> {
    const db = await readDb();
    db.sales.estimations = db.sales.estimations.filter(e => e.id !== estimationId);
    await writeDb(db);
}

export async function getQuotations(): Promise<Quotation[]> {
    const db = await readDb();
    return db.sales.quotations;
}

export async function getQuotationById(id: string): Promise<Quotation | undefined> {
    const db = await readDb();
    return db.sales.quotations.find(q => q.id === id);
}

export async function createQuotation(newQuotation: Quotation): Promise<void> {
    const db = await readDb();
    db.sales.quotations.push(newQuotation);
    await writeDb(db);
}

export async function updateQuotation(updatedQuotation: Quotation): Promise<void> {
    const db = await readDb();
    const index = db.sales.quotations.findIndex(q => q.id === updatedQuotation.id);
    if (index !== -1) {
        db.sales.quotations[index] = updatedQuotation;
        await writeDb(db);
    } else {
        throw new Error(`Quotation with id ${'${updatedQuotation.id}'} not found.`);
    }
}

export async function deleteQuotation(quotationId: string): Promise<void> {
    const db = await readDb();
    db.sales.quotations = db.sales.quotations.filter(q => q.id !== quotationId);
    await writeDb(db);
}


export async function getSalesOrders(): Promise<SalesOrder[]> {
    const db = await readDb();
    return db.sales.salesOrders;
}

export async function getSalesOrderById(id: string): Promise<SalesOrder | undefined> {
  const db = await readDb();
  return db.sales.salesOrders.find(so => so.id === id);
}

export async function updateSalesOrder(updatedSalesOrder: SalesOrder): Promise<void> {
    const db = await readDb();
    const index = db.sales.salesOrders.findIndex(so => so.id === updatedSalesOrder.id);
    if (index !== -1) {
        db.sales.salesOrders[index] = updatedSalesOrder;
        await writeDb(db);
    } else {
        throw new Error(`Sales Order with id ${'${updatedSalesOrder.id}'} not found.`);
    }
}

export async function deleteSalesOrder(salesOrderId: string): Promise<void> {
    const db = await readDb();
    db.sales.salesOrders = db.sales.salesOrders.filter(so => so.id !== salesOrderId);
    await writeDb(db);
}


export async function createSalesOrder(newSalesOrder: SalesOrder): Promise<void> {
    const db = await readDb();
    db.sales.salesOrders.push(newSalesOrder);
    await writeDb(db);
}

export async function getPayments(): Promise<Payment[]> {
    const db = await readDb();
    return db.sales.payments;
}

export async function getPaymentById(id: string): Promise<Payment | undefined> {
    const db = await readDb();
    return db.sales.payments.find(p => p.id === id);
}


export async function createPayment(newPayment: Payment): Promise<void> {
    const db = await readDb();
    db.sales.payments.push(newPayment);
    await writeDb(db);
}

export async function deletePayment(paymentId: string): Promise<void> {
    const db = await readDb();
    db.sales.payments = db.sales.payments.filter(p => p.id !== paymentId);
    await writeDb(db);
}

export async function getInvoices(): Promise<Invoice[]> {
    const db = await readDb();
    return db.sales.invoices;
}

export async function getInvoiceById(id: string): Promise<Invoice | undefined> {
    const db = await readDb();
    return db.sales.invoices.find(i => i.id === id);
}


export async function createInvoice(newInvoice: Invoice): Promise<void> {
    const db = await readDb();
    db.sales.invoices.push(newInvoice);
    await writeDb(db);
}

export async function updateInvoice(updatedInvoice: Invoice): Promise<void> {
    const db = await readDb();
    const index = db.sales.invoices.findIndex(inv => inv.id === updatedInvoice.id);
    if (index !== -1) {
        db.sales.invoices[index] = updatedInvoice;
        await writeDb(db);
    } else {
        throw new Error(`Invoice with id ${'${updatedInvoice.id}'} not found.`);
    }
}

export async function deleteInvoice(invoiceId: string): Promise<void> {
    const db = await readDb();
    db.sales.invoices = db.sales.invoices.filter(i => i.id !== invoiceId);
    await writeDb(db);
}


// Accounting
export async function getAccounts(): Promise<Account[]> {
    const db = await readDb();
    return db.accounting.accounts;
}

export async function createAccount(newAccount: Account): Promise<void> {
    const db = await readDb();
    db.accounting.accounts.push(newAccount);
    await writeDb(db);
}

export async function updateAccount(accountId: string, updatedFields: Partial<Omit<Account, 'id' | 'balance'>>): Promise<void> {
    const db = await readDb();
    const index = db.accounting.accounts.findIndex(a => a.id === accountId);
    if (index !== -1) {
        db.accounting.accounts[index] = { ...db.accounting.accounts[index], ...updatedFields };
        await writeDb(db);
    } else {
        throw new Error(`Account with id ${'${accountId}'} not found.`);
    }
}

export async function deleteAccount(accountId: string): Promise<void> {
    const db = await readDb();
    db.accounting.accounts = db.accounting.accounts.filter(a => a.id !== accountId);
    await writeDb(db);
}

export async function updateAccountBalance(accountId: string, newBalance: number): Promise<void> {
    const db = await readDb();
    const index = db.accounting.accounts.findIndex(a => a.id === accountId);
    if (index !== -1) {
        db.accounting.accounts[index].balance = newBalance;
        await writeDb(db);
    } else {
        throw new Error(`Account with id ${'${accountId}'} not found.`);
    }
}

export async function getJournals(): Promise<Journal[]> {
    const db = await readDb();
    return db.accounting.journals;
}

export async function getJournalByNote(note: string): Promise<Journal | undefined> {
    const db = await readDb();
    return db.accounting.journals.find(j => j.notes === note);
}

export async function createJournal(newJournal: Journal): Promise<void> {
    const db = await readDb();
    db.accounting.journals.push(newJournal);
    await writeDb(db);
}

export async function updateJournal(updatedJournal: Journal): Promise<void> {
    const db = await readDb();
    const index = db.accounting.journals.findIndex(j => j.id === updatedJournal.id);
    if (index !== -1) {
        db.accounting.journals[index] = updatedJournal;
        await writeDb(db);
    } else {
        throw new Error(`Journal with id ${'${updatedJournal.id}'} not found.`);
    }
}

export async function deleteJournal(journalId: string): Promise<void> {
    const db = await readDb();
    db.accounting.journals = db.accounting.journals.filter(j => j.id !== journalId);
    await writeDb(db);
}


export async function getExpenses(): Promise<Expense[]> {
    const db = await readDb();
    return db.accounting.expenses;
}

export async function createExpense(newExpense: Expense): Promise<void> {
    const db = await readDb();
    db.accounting.expenses.push(newExpense);
    await writeDb(db);
}

export async function updateExpense(updatedExpense: Expense): Promise<void> {
    const db = await readDb();
    const index = db.accounting.expenses.findIndex(e => e.id === updatedExpense.id);
    if (index !== -1) {
        db.accounting.expenses[index] = updatedExpense;
        await writeDb(db);
    } else {
        throw new Error(`Expense with id ${'${updatedExpense.id}'} not found.`);
    }
}

export async function deleteExpense(expenseId: string): Promise<void> {
    const db = await readDb();
    db.accounting.expenses = db.accounting.expenses.filter(e => e.id !== expenseId);
    await writeDb(db);
}

export async function getFixedAssets(): Promise<FixedAsset[]> {
    const db = await readDb();
    return db.accounting.fixedAssets || [];
}

export async function createFixedAsset(newAsset: FixedAsset): Promise<void> {
    const db = await readDb();
    if (!db.accounting.fixedAssets) {
        db.accounting.fixedAssets = [];
    }
    db.accounting.fixedAssets.push(newAsset);
    await writeDb(db);
}

export async function updateFixedAsset(updatedAsset: FixedAsset): Promise<void> {
    const db = await readDb();
    const index = db.accounting.fixedAssets.findIndex(a => a.id === updatedAsset.id);
    if (index !== -1) {
        db.accounting.fixedAssets[index] = updatedAsset;
        await writeDb(db);
    } else {
        throw new Error(`Fixed Asset with id ${'${updatedAsset.id}'} not found.`);
    }
}

export async function createDepreciationEntry(newEntry: DepreciationEntry): Promise<void> {
    const db = await readDb();
    if (!db.accounting.depreciationEntries) {
        db.accounting.depreciationEntries = [];
    }
    db.accounting.depreciationEntries.push(newEntry);
    await writeDb(db);
}


// Store
export async function getDespatches(): Promise<Despatch[]> {
    const db = await readDb();
    return db.store.despatches;
}

export async function createDespatch(newDespatch: Despatch): Promise<void> {
    const db = await readDb();
    db.store.despatches.push(newDespatch);
    await writeDb(db);
}

export async function updateDespatch(updatedDespatch: Despatch): Promise<void> {
    const db = await readDb();
    const index = db.store.despatches.findIndex(d => d.id === updatedDespatch.id);
    if (index !== -1) {
      db.store.despatches[index] = updatedDespatch;
      await writeDb(db);
    } else {
      throw new Error(`Despatch with id ${'${updatedDespatch.id}'} not found.`);
    }
}

export async function deleteDespatch(despatchId: string): Promise<void> {
    const db = await readDb();
    db.store.despatches = db.store.despatches.filter(d => d.id !== despatchId);
    await writeDb(db);
}

export async function getGoodsReceivedNotes(): Promise<GoodsReceivedNote[]> {
    const db = await readDb();
    return db.store.goodsReceivedNotes || [];
}

export async function getGoodsReceivedNoteById(id: string): Promise<GoodsReceivedNote | undefined> {
    const db = await readDb();
    return db.store.goodsReceivedNotes?.find(grn => grn.id === id);
}


export async function createGoodsReceivedNote(newGrn: GoodsReceivedNote): Promise<void> {
    const db = await readDb();
    if (!db.store.goodsReceivedNotes) {
        db.store.goodsReceivedNotes = [];
    }
    db.store.goodsReceivedNotes.push(newGrn);
    await writeDb(db);
}

export async function deleteGoodsReceivedNote(grnId: string): Promise<void> {
    const db = await readDb();
    if (db.store.goodsReceivedNotes) {
        db.store.goodsReceivedNotes = db.store.goodsReceivedNotes.filter(grn => grn.id !== grnId);
        await writeDb(db);
    }
}

// Attendance
export async function getAttendance(): Promise<Attendance[]> {
    const db = await readDb();
    return db.attendance.attendance;
}

export async function getAttendanceByDate(date: string): Promise<Attendance[]> {
    const db = await readDb();
    return db.attendance.attendance.filter(a => a.date === date);
}

export async function createOrUpdateAttendance(attendanceRecords: Attendance[]): Promise<void> {
    const db = await readDb();
    attendanceRecords.forEach(record => {
        const index = db.attendance.attendance.findIndex(a => a.id === record.id);
        if (index !== -1) {
            db.attendance.attendance[index] = record;
        } else {
            db.attendance.attendance.push(record);
        }
    });
    await writeDb(db);
}

// Backup and Restore
export async function getDbJsonContent(): Promise<{ content: string | null; error?: string }> {
  try {
    const db = await readDb();
    return { content: JSON.stringify(db, null, 2) };
  } catch (error) {
    console.error('Database read error:', error);
    return { content: null, error: 'Failed to read database file.' };
  }
}

export async function restoreDbFromJsonContent(content: string): Promise<{ success: boolean; error?: string }> {
  try {
    const backupData = JSON.parse(content) as Database;
    // Perform a basic validation to ensure it's a valid backup structure
    if (!backupData.projectManagement) { // Check for a top-level key
        throw new Error('Invalid backup file structure. Missing core modules.');
    }
    await writeDb(backupData);
    return { success: true };
  } catch (error: any) {
    console.error('Database restore error:', error);
    if (error instanceof SyntaxError) {
      return { success: false, error: 'Invalid JSON file format.' };
    }
    return { success: false, error: `Failed to restore database: ${'${error.message}'}` };
  }
}

// Get vendors
export async function getVendors(): Promise<Vendor[]> {
    const db = await readDb();
    return db.purchase.vendors;
}

// Create vendor
export async function createVendor(newVendor: Vendor): Promise<void> {
    const db = await readDb();
    db.purchase.vendors.push(newVendor);
    await writeDb(db);
}

// Update vendor
export async function updateVendor(updatedVendor: Vendor): Promise<void> {
    const db = await readDb();
    const index = db.purchase.vendors.findIndex(v => v.id === updatedVendor.id);
    if (index !== -1) {
        db.purchase.vendors[index] = updatedVendor;
        await writeDb(db);
    } else {
        throw new Error(`Vendor with id ${'${updatedVendor.id}'} not found.`);
    }
}

// Delete vendor
export async function deleteVendor(vendorId: string): Promise<void> {
    const db = await readDb();
    db.purchase.vendors = db.purchase.vendors.filter(v => v.id !== vendorId);
    await writeDb(db);
}


// Unit Functions
export async function createUnit(uom: UnitOfMeasure): Promise<void> {
    const db = await readDb();
    db.purchase.units.push(uom);
    await writeDb(db);
}

export async function updateUnit(updatedUom: UnitOfMeasure): Promise<void> {
    const db = await readDb();
    const index = db.purchase.units.findIndex(u => u.id === updatedUom.id);
    if (index !== -1) {
        db.purchase.units[index] = updatedUom;
    } else {
        throw new Error(`Unit of Measure with id ${'${updatedUom.id}'} not found.`);
    }
    await writeDb(db);
}


export async function deleteUnit(uomId: string): Promise<{ success: boolean; message: string }> {
    const db = await readDb();
    
    const uomToDelete = db.purchase.units.find(u => u.id === uomId);
    if (!uomToDelete) {
        return { success: false, message: "Unit of Measure not found." };
    }

    const allUnitsInUom = uomToDelete.units.map(u => u.abbreviation);

    // Check if any unit in this UoM is used in any product
    const isInUse = db.purchase.products.some(p => allUnitsInUom.includes(p.unit));
    if (isInUse) {
        return { success: false, message: "Cannot delete. One or more units in this group are assigned to a product." };
    }

    db.purchase.units = db.purchase.units.filter(u => u.id !== uomId);
    await writeDb(db);
    return { success: true, message: "Unit of Measure group deleted." };
}

export async function getUnits(): Promise<UnitOfMeasure[]> {
    const db = await readDb();
    return db.purchase.units || [];
}
