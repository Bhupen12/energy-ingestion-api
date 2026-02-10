import {
  pgTable,
  varchar,
  doublePrecision,
  timestamp,
} from 'drizzle-orm/pg-core';

export const liveMeters = pgTable('live_meters', {
  meterId: varchar('meter_id', { length: 50 }).primaryKey(),
  lastKwhConsumedAc: doublePrecision('last_kwh_consumed_ac').notNull(),
  lastVoltage: doublePrecision('last_voltage').notNull(),
  updatedAt: timestamp('updated_at').defaultNow(),
});
