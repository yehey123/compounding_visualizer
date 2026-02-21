import { SimulationData } from "../types/simulation";

export class ResultResampler {
  resampleToMonthly(data: SimulationData[]): SimulationData[] {
    if (data.length === 0) return [];

    const resampled: SimulationData[] = [];
    const seenMonths = new Set<string>();

    data.forEach((point) => {
      const date = new Date(point.date);
      const monthKey = `${date.getFullYear()}-${date.getMonth()}`;

      if (!seenMonths.has(monthKey)) {
        resampled.push(point);
        seenMonths.add(monthKey);
      }
    });

    // Ensure the last point is always included
    const lastPoint = data[data.length - 1];
    const lastResampledPoint = resampled[resampled.length - 1];
    
    if (lastResampledPoint && lastPoint.date !== lastResampledPoint.date) {
      resampled.push(lastPoint);
    }

    return resampled;
  }

  formatForChart(
    paths: Record<string, SimulationData[]>,
    fundNames: string[]
  ): Record<string, string | number>[] {
    const pathKeys = Object.keys(paths);
    if (pathKeys.length === 0) return [];

    const firstPathKey = pathKeys[0];
    const firstPath = paths[firstPathKey];

    return firstPath.map((point, rowIndex) => {
      const date = new Date(point.date);
      const dateStr = `${date.getFullYear()}/${(date.getMonth() + 1).toString().padStart(2, '0')}`;
      
      const row: Record<string, string | number> = { date: dateStr };

      pathKeys.forEach((key, index) => {
        const pathData = paths[key];
        if (rowIndex < pathData.length) {
          const seriesName = fundNames[index] || `Fund ${index + 1}`;
          row[seriesName] = pathData[rowIndex].account_value;
          row[`${seriesName} (Real)`] = pathData[rowIndex].purchasing_power;
        }
      });

      return row;
    });
  }
}
