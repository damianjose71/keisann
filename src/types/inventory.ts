import { z } from "zod";

export enum TenantId {
  DEFAULT = "default",
}

export enum ProductType {
  ACCESSORY = "accessory",
  CASE = "case",
  SCREEN_PROTECTOR = "screen_protector",
  CHARGER = "charger",
  CABLE = "cable",
  CLEANER = "cleaner",
  OTHER = "other",
}

export enum InventoryMovementType {
  PURCHASE_IN = "purchase_in",
  SALE_OUT = "sale_out",
  ADJUSTMENT_IN = "adjustment_in",
  ADJUSTMENT_OUT = "adjustment_out",
  RETURN_IN = "return_in",
  RETURN_OUT = "return_out",
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  type: ProductType;
  unitPrice: number;
  costPerUnit: number;
  wacCostPerUnit: number;
  barcode?: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryMovement {
  id: string;
  productId: string;
  type: InventoryMovementType;
  quantity: number;
  costPerUnit: number;
  totalCost: number;
  wacBefore?: number;
  wacAfter?: number;
  referenceId?: string;
  referenceType?: "purchase_order" | "sale_order" | "adjustment" | "return";
  userId: string;
  tenantId: TenantId;
  createdAt: Date;
}

export interface InventoryBalance {
  productId: string;
  quantity: number;
  wacCostPerUnit: number;
  totalValue: number;
  lastMovementAt: Date;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  items: PurchaseOrderItem[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  status: "draft" | "pending" | "received" | "cancelled";
  receivedDate?: Date;
  userId: string;
  tenantId: TenantId;
  createdAt: Date;
  updatedAt: Date;
}

export interface PurchaseOrderItem {
  id: string;
  purchaseOrderId: string;
  productId: string;
  quantity: number;
  unitCost: number;
  totalPrice: number;
  receivedQuantity: number;
}

export interface SaleOrder {
  id: string;
  date: Date;
  customerName: string;
  customerId?: string;
  items: SaleOrderItem[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paymentAmount: number;
  shippingCost: number;
  shippingType: "customer_paid" | "keisann_paid";
  paymentMethod: "nequi" | "bancolombia" | "cash" | "cash_on_delivery";
  status: "pending_delivery" | "delivered_pending_payment" | "completed" | "paid";
  netProfit: number;
  userId: string;
  tenantId: TenantId;
  createdAt: Date;
  updatedAt: Date;
}

export interface SaleOrderItem {
  id: string;
  saleOrderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  packagingCost: number;
}

export enum ExpenseType {
  ADVERTISING = "advertising",
  SHIPPING = "shipping",
  TRANSPORT = "transport",
  OTHER = "other",
}

export interface Expense {
  id: string;
  type: ExpenseType;
  amount: number;
  description: string;
  createdAt: Date;
  userId: string;
  tenantId: TenantId;
}

export interface FinancialTransaction {
  id: string;
  type: "sale" | "purchase" | "expense" | "payment" | "adjustment";
  amount: number;
  relatedId?: string;
  relatedType?: string;
  description?: string;
  userId: string;
  tenantId: TenantId;
  createdAt: Date;
}

export interface WacCalculationResult {
  wacCostPerUnit: number;
  totalQuantity: number;
  totalCost: number;
}

export function calculateWac(
  currentQuantity: number,
  currentWac: number,
  incomingQuantity: number,
  incomingCost: number
): WacCalculationResult {
  if (currentQuantity <= 0 && incomingQuantity > 0) {
    return {
      wacCostPerUnit: incomingCost,
      totalQuantity: incomingQuantity,
      totalCost: incomingQuantity * incomingCost,
    };
  }

  const totalQuantity = currentQuantity + incomingQuantity;
  const totalCost = (currentWac * currentQuantity) + (incomingCost * incomingQuantity);
  const wacCostPerUnit = totalCost / totalQuantity;

  return {
    wacCostPerUnit,
    totalQuantity,
    totalCost,
  };
}

export function calculateInventoryValue(balances: InventoryBalance[]): {
  totalQuantity: number;
  totalValue: number;
} {
  return balances.reduce(
    (acc, balance) => ({
      totalQuantity: acc.totalQuantity + balance.quantity,
      totalValue: acc.totalValue + balance.totalValue,
    }),
    { totalQuantity: 0, totalValue: 0 }
  );
}

export function processInventoryMovement(
  movement: InventoryMovement,
  currentBalance: InventoryBalance | null
): InventoryBalance {
  const isInbound = [
    InventoryMovementType.PURCHASE_IN,
    InventoryMovementType.ADJUSTMENT_IN,
    InventoryMovementType.RETURN_IN,
  ].includes(movement.type);

  const currentQuantity = currentBalance?.quantity ?? 0;
  const currentWac = currentBalance?.wacCostPerUnit ?? 0;

  const wacResult = calculateWac(
    currentQuantity,
    currentWac,
    Math.abs(movement.quantity),
    Math.abs(movement.costPerUnit)
  );

  let newQuantity = currentQuantity;
  if (isInbound) {
    newQuantity += Math.abs(movement.quantity);
  } else {
    newQuantity -= Math.abs(movement.quantity);
  }

  return {
    productId: movement.productId,
    quantity: newQuantity,
    wacCostPerUnit: wacResult.wacCostPerUnit,
    totalValue: wacResult.totalCost,
    lastMovementAt: movement.createdAt,
  };
}

export const ProductSchema = z.object({
  id: z.string().uuid(),
  sku: z.string().min(1),
  name: z.string().min(1),
  type: z.nativeEnum(ProductType),
  unitPrice: z.number().positive(),
  costPerUnit: z.number().positive(),
  wacCostPerUnit: z.number().nonnegative(),
  barcode: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const PurchaseOrderSchema = z.object({
  id: z.string().uuid(),
  supplierId: z.string().uuid(),
  items: z.array(
    z.object({
      id: z.string().uuid(),
      purchaseOrderId: z.string().uuid(),
      productId: z.string().uuid(),
      quantity: z.number().positive(),
      unitCost: z.number().positive(),
      totalPrice: z.number().positive(),
      receivedQuantity: z.number().min(0).default(0),
    })
  ),
  subtotal: z.number().nonnegative(),
  taxAmount: z.number().nonnegative(),
  totalAmount: z.number().positive(),
  status: z.enum(["draft", "pending", "received", "cancelled"]),
  receivedDate: z.date().optional(),
  userId: z.string().uuid(),
  tenantId: z.nativeEnum(TenantId),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const SaleOrderSchema = z.object({
  id: z.string().uuid(),
  customerId: z.string().uuid(),
  items: z.array(
    z.object({
      id: z.string().uuid(),
      saleOrderId: z.string().uuid(),
      productId: z.string().uuid(),
      quantity: z.number().positive(),
      unitPrice: z.number().positive(),
      totalPrice: z.number().positive(),
    })
  ),
  subtotal: z.number().nonnegative(),
  taxAmount: z.number().nonnegative(),
  totalAmount: z.number().positive(),
  status: z.enum(["draft", "pending", "processing", "completed", "cancelled", "returned"]),
  paymentStatus: z.enum(["pending", "partial", "paid", "refunded"]),
  userId: z.string().uuid(),
  tenantId: z.nativeEnum(TenantId),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const InventoryMovementSchema = z.object({
  id: z.string().uuid(),
  productId: z.string().uuid(),
  type: z.nativeEnum(InventoryMovementType),
  quantity: z.number().int().refine(n => n !== 0, { message: "Quantity must not be 0" }),
  costPerUnit: z.number().positive(),
  totalCost: z.number().positive(),
  referenceId: z.string().optional(),
  referenceType: z.enum(["purchase_order", "sale_order", "adjustment", "return"]).optional(),
  userId: z.string().uuid(),
  tenantId: z.nativeEnum(TenantId),
  createdAt: z.date(),
});