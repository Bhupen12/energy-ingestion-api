import { Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { DRIZZLE } from 'src/drizzle/drizzle.module';
import { type DrizzleDB } from 'src/drizzle/types/drizzle';

@Injectable()
export class AnalyticsService {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: DrizzleDB,
  ) {}

  async getVehiclePerformance(vehicleId: string) {
    const result = await this.db.execute(sql`
        WITH last_24h_vehicle AS (
          SELECT
            SUM(kwh_delivered_dc) AS total_dc,
            AVG(battery_temp) AS avg_battery_temp
          FROM vehicle_readings
          WHERE vehicle_id = ${vehicleId}
            AND timestamp >= NOW() - INTERVAL '24 hours'
        ),
        last_24h_meter AS (
          SELECT
            SUM(kwh_consumed_ac) AS total_ac
          FROM meter_readings
          WHERE meter_id = ${vehicleId}
            AND timestamp >= NOW() - INTERVAL '24 hours'
        )
        SELECT
          m.total_ac,
          v.total_dc,
          (v.total_dc / NULLIF(m.total_ac, 0)) * 100 AS efficiency_ratio,
          v.avg_battery_temp
        FROM last_24h_vehicle v
        CROSS JOIN last_24h_meter m;
      `);

    const row = result.rows[0];

    return {
      vehicleId,
      totalEnergyConsumedAc: Number(row?.total_ac ?? 0),
      totalEnergyDeliveredDc: Number(row?.total_dc ?? 0),
      efficiencyRatio: Number(row?.efficiency_ratio ?? 0),
      averageBatteryTem: Number(row?.avg_battery_temp ?? 0),
    };
  }
}
