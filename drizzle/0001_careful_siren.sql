CREATE TABLE "vehicle_readings" (
	"id" serial PRIMARY KEY NOT NULL,
	"vehicle_id" varchar(50) NOT NULL,
	"soc" integer NOT NULL,
	"kwh_delivered_dc" double precision NOT NULL,
	"battery_temp" double precision NOT NULL,
	"timestamp" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "live_meters" (
	"meter_id" varchar(50) PRIMARY KEY NOT NULL,
	"last_kwh_consumed_ac" double precision NOT NULL,
	"last_voltage" double precision NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "live_vehicles" (
	"vehicle_id" varchar(50) PRIMARY KEY NOT NULL,
	"current_soc" integer NOT NULL,
	"last_kwh_delivered_dc" double precision NOT NULL,
	"updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX "idx_vehicle_time" ON "vehicle_readings" USING btree ("vehicle_id","timestamp");