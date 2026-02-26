import type { Order, Shipment } from '../data/store/store.interface';
import type { OrderStatus } from '../data/store/store.interface';
import type { ShipmentStatus } from '../data/store/store.interface';
import type { LineItem } from '../data/store/store.interface';

type MongoDoc = Record<string, unknown>;

function toObj(doc: MongoDoc | { toObject?: () => MongoDoc }): MongoDoc {
  if (
    doc &&
    typeof (doc as { toObject?: () => MongoDoc }).toObject === 'function'
  ) {
    return (doc as { toObject: () => MongoDoc }).toObject();
  }
  return doc as MongoDoc;
}

export function orderDocToDomain(
  doc: MongoDoc | { toObject?: () => MongoDoc },
): Order {
  const o = toObj(doc);
  return {
    id: String(o._id),
    status: (o.status as OrderStatus) ?? 'Receiving',
    units: Number(o.units) || 0,
    lineItems: (Array.isArray(o.lineItems) ? o.lineItems : []) as LineItem[],
    assignedUser: o.assignedUser as string | undefined,
    priorityScore: o.priorityScore as number | undefined,
    createdAt: new Date((o.createdAt as Date) ?? Date.now()),
    updatedAt: new Date((o.updatedAt as Date) ?? Date.now()),
    eta: o.eta ? new Date(o.eta as Date) : undefined,
    shipmentId: o.shipmentId as string | undefined,
    auditPassRate: o.auditPassRate as number | undefined,
    slotUsagePercent: o.slotUsagePercent as number | undefined,
    palletsInProgress: o.palletsInProgress as number | undefined,
    availableLocations: o.availableLocations as number | undefined,
  };
}

export function shipmentDocToDomain(
  doc: MongoDoc | { toObject?: () => MongoDoc },
): Shipment {
  const s = toObj(doc);
  return {
    id: String(s._id),
    carrier: String(s.carrier),
    eta: new Date(s.eta as Date),
    pallets: Number(s.pallets),
    dock: String(s.dock),
    status: (s.status as ShipmentStatus) ?? 'Scheduled',
    createdAt: new Date((s.createdAt as Date) ?? Date.now()),
    updatedAt: new Date((s.updatedAt as Date) ?? Date.now()),
  };
}
