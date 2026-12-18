export const periods = [
  { month: "Июнь", warm: 92, hot: 9 },
  { month: "Июль", warm: 127, hot: 14 },
  { month: "Август", warm: 176, hot: 18 },
] as const;

export const launch = {
  average: 420,
  peak: 690,
  hotPeak: 86,
  eveningShare: 64,
  eveningWindow: "18:30–22:30",
  peakDays: 2,
};

export const outsourcing = {
  people: 12,
  perShift: 9.2,
  calls: 96,
  messages: 118,
  phoneMinutes: 128,
  activityHours: 6.2,
  medianFirstTouch: "8 ч 40 мин",
  within15Minutes: 6,
  within3WorkHours: 34,
  automationFirst: 65,
};

export const funnels = {
  warm: { label: "Тёплые контакты", values: [100, 64, 18, 7] },
  hot: { label: "Горячие заявки", values: [100, 82, 61, 43] },
};

export const funnelSteps = [
  "Поступило в работу",
  "Начали диалог",
  "Оформили заказ или внесли деньги",
  "Полностью оплатили за 14 дней",
];

export const staffing = {
  dailyHours: 48,
  hoursPerManager: 7,
  daysPerWeek: 7,
  standardShiftsPerWeek: 5,
  alternativeShiftsPerWeek: 6,
  reserveShare: 0.15,
};

const dailyManagers = Math.ceil(staffing.dailyHours / staffing.hoursPerManager);
const weeklyShifts = dailyManagers * staffing.daysPerWeek;

export const staffingPlan = {
  dailyManagers,
  weeklyShifts,
  base: Math.ceil(weeklyShifts / staffing.standardShiftsPerWeek),
  alternative: Math.ceil(weeklyShifts / staffing.alternativeShiftsPerWeek),
  withReserve: Math.ceil(
    weeklyShifts / (staffing.standardShiftsPerWeek * (1 - staffing.reserveShare)),
  ),
};

export function calculateShift(managers: number) {
  const capacity = managers * staffing.hoursPerManager;
  const difference = capacity - staffing.dailyHours;

  return {
    perManager: staffing.dailyHours / managers,
    capacity,
    difference,
    status:
      managers < staffingPlan.dailyManagers
        ? "deficit"
        : managers === staffingPlan.dailyManagers
          ? "balance"
          : "reserve",
  } as const;
}

export const numberFormat = new Intl.NumberFormat("ru-RU", {
  maximumFractionDigits: 1,
});
