import {
  pgTable,
  serial,
  varchar,
  doublePrecision,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';

export const meterReadings = pgTable(
  'meter_readings',
  {
    id: serial('id').primaryKey(),
    meterId: varchar('meter_id', { length: 50 }).notNull(),
    kwhConsumedAc: doublePrecision('kwh_consumed_ac').notNull(),
    voltage: doublePrecision('voltage').notNull(),
    timestamp: timestamp('timestamp').notNull(),
  },
  (t) => ({
    meterTimeIdx: index('idx_meter_time').on(t.meterId, t.timestamp),
  }),
);
