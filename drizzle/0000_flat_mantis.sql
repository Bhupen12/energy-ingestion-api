CREATE TABLE "meter_readings" (
	"id" serial PRIMARY KEY NOT NULL,
	"meter_id" varchar(50) NOT NULL,
	"kwh_consumed_ac" double precision NOT NULL,
	"voltage" double precision NOT NULL,
	"timestamp" timestamp NOT NULL
);
--> statement-breakpoint
CREATE INDEX "idx_meter_time" ON "meter_readings" USING btree ("meter_id","timestamp");