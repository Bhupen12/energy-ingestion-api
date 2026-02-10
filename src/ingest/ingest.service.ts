import { Inject, Injectable } from '@nestjs/common';
import { IngestMeterDto } from './dto/ingest-meter.dto';
import { IngestVehicleDto } from './dto/ingest-vehicle.dto';
import { DRIZZLE } from 'src/drizzle/drizzle.module';
import { type DrizzleDB } from 'src/drizzle/types/drizzle';
import * as schema from '../drizzle/schema/index';

@Injectable()
export class IngestService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: DrizzleDB,
  ) {}

  async ingestMeter(dto: IngestMeterDto) {
    const { meterId, kwhConsumedAc, timestamp, voltage } = dto;

    await this.db.transaction(async (tx) => {
      await tx.insert(schema.meterReadings).values({
        meterId,
        kwhConsumedAc,
        voltage,
        timestamp: new Date(timestamp),
      });

      await tx
        .insert(schema.liveMeters)
        .values({
          meterId,
          lastKwhConsumedAc: kwhConsumedAc,
          lastVoltage: voltage,
          updatedAt: new Date(timestamp),
        })
        .onConflictDoUpdate({
          target: schema.liveMeters.meterId,
          set: {
            lastKwhConsumedAc: kwhConsumedAc,
            lastVoltage: voltage,
            updatedAt: new Date(timestamp),
          },
        });
    });
    return { status: 'meter_ingested' };
  }

  async ingestVehicle(dto: IngestVehicleDto) {
    const { vehicleId, soc, kwhDeliveredDc, batteryTemp, timestamp } = dto;

    await this.db.transaction(async (tx) => {
      // 1️⃣ History path — append only
      await tx.insert(schema.vehicleReadings).values({
        vehicleId,
        soc,
        kwhDeliveredDc,
        batteryTemp,
        timestamp: new Date(timestamp),
      });

      await tx
        .insert(schema.liveVehicles)
        .values({
          vehicleId,
          currentSoc: soc,
          lastKwhDeliveredDc: kwhDeliveredDc,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: schema.liveVehicles.vehicleId,
          set: {
            currentSoc: soc,
            lastKwhDeliveredDc: kwhDeliveredDc,
            updatedAt: new Date(),
          },
        });
    });

    return { status: 'vehicle_ingested' };
  }
}
