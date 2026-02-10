import {
  pgTable,
  serial,
  varchar,
  doublePrecision,
  integer,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';

export const vehicleReadings = pgTable(
  'vehicle_readings',
  {
    id: serial('id').primaryKey(),
    vehicleId: varchar('vehicle_id', { length: 50 }).notNull(),
    soc: integer('soc').notNull(),
    kwhDeliveredDc: doublePrecision('kwh_delivered_dc').notNull(),
    batteryTemp: doublePrecision('battery_temp').notNull(),
    timestamp: timestamp('timestamp').notNull(),
  },
  (t) => ({
    vehicleTimeIdx: index('idx_vehicle_time').on(t.vehicleId, t.timestamp),
  }),
);
