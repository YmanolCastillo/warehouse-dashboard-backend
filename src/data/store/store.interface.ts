export enum OrderStatus {
  Receiving = 'Receiving',
  PutAway = 'Put Away',
  Picking = 'Picking',
  PreShipAudit = 'Pre-Ship Audit',
  Outbound = 'Outbound',
}

export enum ShipmentStatus {
  Scheduled = 'Scheduled',
  Arrived = 'Arrived',
  Unloading = 'Unloading',
}

export interface LineItem {
  item: string;
  quantity: number;
}

export interface Order {
  id: string;
  status: OrderStatus;
  units: number;
  lineItems: LineItem[];
  assignedUser?: string;
  priorityScore?: number;
  createdAt: Date;
  updatedAt: Date;
  eta?: Date;
  shipmentId?: string;
  /** Pre-Ship Audit: % of items passed (0-100). */
  auditPassRate?: number;
  /** Put Away: % of slot/capacity used (0-100). */
  slotUsagePercent?: number;
  /** Put Away: pallets currently being put away. */
  palletsInProgress?: number;
  /** Put Away: count of available slot locations. */
  availableLocations?: number;
}

export interface Shipment {
  id: string;
  carrier: string;
  eta: Date;
  pallets: number;
  dock: string;
  status: ShipmentStatus;
  createdAt: Date;
  updatedAt: Date;
}

export interface StoreData {
  orders: Order[];
  shipments: Shipment[];
}
