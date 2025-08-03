export interface FastenerWeight {
  sizeMetric: string;
  sizeInch?: string;
  weightKgPer1000Ms?: number | null;
  weightKgPer1000Ht?: number | null;
}

export const fastenerStandards: {
  bolts: FastenerWeight[];
  nuts: FastenerWeight[];
  washers: FastenerWeight[];
} = {
  bolts: [
    { sizeMetric: "M5", weightKgPer1000Ms: 9.3, weightKgPer1000Ht: null },
    { sizeMetric: "M6", weightKgPer1000Ms: 16.0, weightKgPer1000Ht: null },
    { sizeMetric: "M8", weightKgPer1000Ms: 38.0, weightKgPer1000Ht: null },
    { sizeMetric: "M10", weightKgPer1000Ms: 67.0, weightKgPer1000Ht: null },
    { sizeMetric: "M12", weightKgPer1000Ms: 116.0, weightKgPer1000Ht: null },
    { sizeMetric: "M16", weightKgPer1000Ms: 270.0, weightKgPer1000Ht: 280.0 },
    { sizeMetric: "M20", weightKgPer1000Ms: 530.0, weightKgPer1000Ht: 550.0 },
    { sizeMetric: "M24", weightKgPer1000Ms: 920.0, weightKgPer1000Ht: 960.0 },
    { sizeMetric: "M30", weightKgPer1000Ms: 1800.0, weightKgPer1000Ht: 1900.0 },
    { sizeMetric: "M36", weightKgPer1000Ms: 2900.0, weightKgPer1000Ht: 3100.0 },
  ],
  nuts: [
    { sizeMetric: "M5", weightKgPer1000Ms: 1.6, weightKgPer1000Ht: null },
    { sizeMetric: "M6", weightKgPer1000Ms: 2.8, weightKgPer1000Ht: null },
    { sizeMetric: "M8", weightKgPer1000Ms: 6.8, weightKgPer1000Ht: null },
    { sizeMetric: "M10", weightKgPer1000Ms: 12.0, weightKgPer1000Ht: null },
    { sizeMetric: "M12", weightKgPer1000Ms: 19.0, weightKgPer1000Ht: null },
    { sizeMetric: "M16", weightKgPer1000Ms: 42.0, weightKgPer1000Ht: 45.0 },
    { sizeMetric: "M20", weightKgPer1000Ms: 78.0, weightKgPer1000Ht: 82.0 },
    { sizeMetric: "M24", weightKgPer1000Ms: 130.0, weightKgPer1000Ht: 140.0 },
    { sizeMetric: "M30", weightKgPer1000Ms: 260.0, weightKgPer1000Ht: 270.0 },
    { sizeMetric: "M36", weightKgPer1000Ms: 460.0, weightKgPer1000Ht: 480.0 },
  ],
  washers: [
    { sizeMetric: "M3", weightKgPer1000Ms: 0.01, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M4", weightKgPer1000Ms: 0.02, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M5", weightKgPer1000Ms: 0.04, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M6", weightKgPer1000Ms: 0.11, weightKgPer1000Ht: null, sizeInch: '1/4"' },
    { sizeMetric: "M8", weightKgPer1000Ms: 0.20, weightKgPer1000Ht: null, sizeInch: '5/16"' },
    { sizeMetric: "M10", weightKgPer1000Ms: 0.39, weightKgPer1000Ht: null, sizeInch: '3/8"' },
    { sizeMetric: "M12", weightKgPer1000Ms: 0.58, weightKgPer1000Ht: null, sizeInch: '1/2"' },
    { sizeMetric: "M14", weightKgPer1000Ms: 0.82, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M16", weightKgPer1000Ms: 1.06, weightKgPer1000Ht: 10.60, sizeInch: '5/8"' },
    { sizeMetric: "M18", weightKgPer1000Ms: 1.27, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M20", weightKgPer1000Ms: 1.64, weightKgPer1000Ht: 16.40, sizeInch: '3/4"' },
    { sizeMetric: "M22", weightKgPer1000Ms: 1.75, weightKgPer1000Ht: null, sizeInch: '7/8"' },
    { sizeMetric: "M24", weightKgPer1000Ms: 3.11, weightKgPer1000Ht: 31.10, sizeInch: '1"' },
    { sizeMetric: "M27", weightKgPer1000Ms: 3.94, weightKgPer1000Ht: null, sizeInch: '1 1/8"' },
    { sizeMetric: "M30", weightKgPer1000Ms: 5.05, weightKgPer1000Ht: null, sizeInch: '1 1/4"' },
    { sizeMetric: "M33", weightKgPer1000Ms: 7.10, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M36", weightKgPer1000Ms: 8.73, weightKgPer1000Ht: null, sizeInch: '1 1/2"' },
    { sizeMetric: "M39", weightKgPer1000Ms: 12.60, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M42", weightKgPer1000Ms: 17.50, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M45", weightKgPer1000Ms: 21.20, weightKgPer1000Ht: null, sizeInch: undefined },
    { sizeMetric: "M48", weightKgPer1000Ms: 28.40, weightKgPer1000Ht: null, sizeInch: '2"' },
    { sizeMetric: "M52", weightKgPer1000Ms: 31.90, weightKgPer1000Ht: null, sizeInch: undefined },
  ],
}; 