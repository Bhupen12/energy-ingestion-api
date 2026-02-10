import {
  pgTable,
  varchar,
  doublePrecision,
  integer,
  timestamp,
} from 'drizzle-orm/pg-core';

export const liveVehicles = pgTable('live_vehicles', {
  vehicleId: varchar('vehicle_id', { length: 50 }).primaryKey(),
  currentSoc: integer('current_soc').notNull(),
  lastKwhDeliveredDc: doublePrecision('last_kwh_delivered_dc').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});
