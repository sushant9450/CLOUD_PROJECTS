import {
  ABES_RATE_CARD,
  RULE_THRESHOLDS,
  SYSTEM_PARAMETERS,
  type IaaSSizeKey,
} from "@/config/cloudwise";
import type {
  BreakEvenPoint,
  BreakEvenSummary,
  CostOptionBreakdown,
  ElasticitySimulation,
  EstimateResult,
  HourlyElasticityPoint,
  IaaSSizeComparisonItem,
  MixedPlanCandidate,
  MixedPlanResult,
  RecommendationResult,
  SlaBreachEvent,
  WorkloadInput,
} from "@/lib/types";

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatHourLabel(hour: number): string {
  return `${String(hour % 24).padStart(2, "0")}:00`;
}

export function formatINR(amount: number, decimals = 0): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(amount);
}

/**
 * Exact formula from Problem 2 Page 1:
 * instances needed = ceiling(rps / (instance capacity * target utilisation)), never below minInstances
 */
export function calculateInstancesNeeded(
  rps: number,
  capacityRps: number,
  targetUtilisation: number = SYSTEM_PARAMETERS.targetUtilisation,
  minInstances: number = SYSTEM_PARAMETERS.minInstances
): number {
  const usableCapacity = capacityRps * targetUtilisation;
  if (rps <= 0) return minInstances;
  return Math.max(minInstances, Math.ceil(rps / usableCapacity));
}

function selectIaaSVmSize(
  trafficCurve: number[],
  requested: "auto" | IaaSSizeKey
): {
  selectedSize: IaaSSizeKey;
  comparison: IaaSSizeComparisonItem[];
} {
  const sizeKeys = Object.keys(ABES_RATE_CARD.iaas) as IaaSSizeKey[];
  const rawItems = sizeKeys.map((size) => {
    const spec = ABES_RATE_CARD.iaas[size];
    const needed = trafficCurve.map((rps) =>
      calculateInstancesNeeded(rps, spec.capacityRps)
    );
    const peakInstances = Math.max(...needed);
    const dailyCompute = needed.reduce((sum, n) => sum + n * spec.hourlyRate, 0);
    const onDemandMonthlyCompute = round2(
      dailyCompute * SYSTEM_PARAMETERS.daysPerMonth
    );
    const reservedMonthlyCompute = round2(
      peakInstances *
        spec.hourlyRate *
        (1 - ABES_RATE_CARD.reserved.discountRate) *
        ABES_RATE_CARD.reserved.billedHoursPerMonth
    );
    return {
      size,
      label: `${spec.label} (${spec.specs})`,
      hourlyRate: spec.hourlyRate,
      capacityRps: spec.capacityRps,
      peakInstances,
      onDemandMonthlyCompute,
      reservedMonthlyCompute,
    };
  });

  let selectedSize: IaaSSizeKey;
  if (requested === "auto") {
    selectedSize = rawItems.reduce((best, item) =>
      item.onDemandMonthlyCompute < best.onDemandMonthlyCompute ? item : best
    ).size;
  } else {
    selectedSize = requested;
  }

  return {
    selectedSize,
    comparison: rawItems.map((item) => ({
      ...item,
      selected: item.size === selectedSize,
    })),
  };
}

/**
 * Simulates 24-hour elastic scaling with configurable scale-up delay
 * (default 1 hour: a new instance serves traffic only from the next hour).
 * Uses a 48-hour warm-up pass so hour 00:00 wraps cleanly from hour 23:00.
 */
function simulateElasticity(
  trafficCurve: number[],
  vmSize: IaaSSizeKey
): ElasticitySimulation {
  const spec = ABES_RATE_CARD.iaas[vmSize];
  const { targetUtilisation, scaleUpDelayHours, daysPerMonth, hoursPerMonth } =
    SYSTEM_PARAMETERS;
  const usablePerInstance = spec.capacityRps * targetUtilisation;

  const neededByHour = trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, spec.capacityRps)
  );
  const peakRps = Math.max(...trafficCurve);
  const minRps = Math.min(...trafficCurve);
  const avgRps = trafficCurve.reduce((a, b) => a + b, 0) / 24;
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;
  const peakInstances = Math.max(...neededByHour);

  // Track active capacity and queued scale-ups arriving at future hour indices
  const totalSteps = 48;
  const arrivals: Record<number, number> = {};
  let active = neededByHour[23];
  const steadyHours: HourlyElasticityPoint[] = [];
  const slaBreaches: SlaBreachEvent[] = [];

  for (let step = 0; step < totalSteps; step++) {
    const hour = step % 24;
    const rps = trafficCurve[hour];
    const needed = neededByHour[hour];

    // Bring online any instances whose scale-up delay has completed
    if (arrivals[step]) {
      active += arrivals[step];
      delete arrivals[step];
    }

    if (needed < active) {
      // Scale down immediately and cancel any excess pending arrivals
      active = needed;
      for (const futureKey of Object.keys(arrivals)) {
        delete arrivals[Number(futureKey)];
      }
    }

    const activeServingThisHour = active;

    // Schedule any needed scale-up after delay
    if (needed > activeServingThisHour) {
      if (scaleUpDelayHours <= 0) {
        active = needed;
      } else {
        const alreadyPending = Object.values(arrivals).reduce((a, b) => a + b, 0);
        const deficitAfterPending = needed - (activeServingThisHour + alreadyPending);
        if (deficitAfterPending > 0) {
          const arrivalStep = step + scaleUpDelayHours;
          arrivals[arrivalStep] = (arrivals[arrivalStep] || 0) + deficitAfterPending;
        }
      }
    }

    if (step >= 24) {
      const serving = scaleUpDelayHours <= 0 ? needed : activeServingThisHour;
      const effectiveCapacityRps = round2(serving * usablePerInstance);
      const isSlaBreach = needed > serving;
      const deficitInstances = isSlaBreach ? needed - serving : 0;
      const deficitRps = isSlaBreach
        ? round2(Math.max(0, rps - effectiveCapacityRps))
        : 0;

      const point: HourlyElasticityPoint = {
        hour,
        label: formatHourLabel(hour),
        rps: round2(rps),
        neededInstances: needed,
        activeInstances: serving,
        fixedPeakInstances: peakInstances,
        effectiveCapacityRps,
        isSlaBreach,
        deficitInstances,
        deficitRps,
        hourlyOnDemandCost: round2(needed * spec.hourlyRate),
        hourlyFixedPeakCost: round2(peakInstances * spec.hourlyRate),
      };
      steadyHours.push(point);

      if (isSlaBreach) {
        slaBreaches.push({
          hour,
          label: point.label,
          rps: point.rps,
          neededInstances: needed,
          activeInstances: serving,
          deficitInstances,
          deficitRps,
        });
      }
    }
  }

  const elasticInstanceHoursPerDay = neededByHour.reduce((a, b) => a + b, 0);
  const fixedInstanceHoursPerDay = peakInstances * 24;
  const overProvisioningWastePct =
    fixedInstanceHoursPerDay > 0
      ? round2(
          ((fixedInstanceHoursPerDay - elasticInstanceHoursPerDay) /
            fixedInstanceHoursPerDay) *
            100
        )
      : 0;

  const elasticMonthlyCompute = round2(
    elasticInstanceHoursPerDay * spec.hourlyRate * daysPerMonth
  );
  const fixedPeakMonthlyCompute = round2(
    peakInstances * spec.hourlyRate * hoursPerMonth
  );
  const moneySavedByScaling = round2(
    fixedPeakMonthlyCompute - elasticMonthlyCompute
  );
  const moneySavedByScalingPct =
    fixedPeakMonthlyCompute > 0
      ? round2((moneySavedByScaling / fixedPeakMonthlyCompute) * 100)
      : 0;

  return {
    vmSizeUsed: vmSize,
    vmLabel: spec.label,
    vmCapacityRps: spec.capacityRps,
    vmHourlyRate: spec.hourlyRate,
    usableCapacityPerInstanceRps: round2(usablePerInstance),
    peakRps: round2(peakRps),
    avgRps: round2(avgRps),
    minRps: round2(minRps),
    peakToAvgRatio: round2(peakToAvgRatio),
    peakInstances,
    elasticInstanceHoursPerDay,
    fixedInstanceHoursPerDay,
    overProvisioningWastePct,
    elasticMonthlyCompute,
    fixedPeakMonthlyCompute,
    moneySavedByScaling,
    moneySavedByScalingPct,
    slaBreachHoursCount: slaBreaches.length,
    slaBreaches,
    hourly: steadyHours,
  };
}

/**
 * Bonus feature: Optimal mixed plan (Reserved base + On-Demand burst).
 * Tests every possible reserved base count from 0 to peakInstances and selects the cheapest.
 */
function calculateMixedPlan(
  trafficCurve: number[],
  vmSize: IaaSSizeKey,
  storageCost: number,
  transferCost: number,
  onDemandTotal: number,
  reservedTotal: number
): MixedPlanResult {
  const spec = ABES_RATE_CARD.iaas[vmSize];
  const neededByHour = trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, spec.capacityRps)
  );
  const peakInstances = Math.max(...neededByHour);
  const reservedHourlyRate =
    spec.hourlyRate * (1 - ABES_RATE_CARD.reserved.discountRate);

  const candidates: MixedPlanCandidate[] = [];
  for (let base = 0; base <= peakInstances; base++) {
    const reservedCost = round2(
      base * reservedHourlyRate * ABES_RATE_CARD.reserved.billedHoursPerMonth
    );
    const dailyBurst = neededByHour.reduce(
      (sum, needed) => sum + Math.max(0, needed - base) * spec.hourlyRate,
      0
    );
    const onDemandBurstCost = round2(dailyBurst * SYSTEM_PARAMETERS.daysPerMonth);
    candidates.push({
      reservedBase: base,
      reservedCost,
      onDemandBurstCost,
      computeTotal: round2(reservedCost + onDemandBurstCost),
    });
  }

  const best = candidates.reduce((acc, cur) =>
    cur.computeTotal < acc.computeTotal ? cur : acc
  );
  const total = round2(best.computeTotal + storageCost + transferCost);

  return {
    vmSizeUsed: vmSize,
    optimalReservedBase: best.reservedBase,
    peakInstances,
    reservedMonthlyCompute: best.reservedCost,
    onDemandBurstMonthlyCompute: best.onDemandBurstCost,
    computeTotal: best.computeTotal,
    storage: storageCost,
    transfer: transferCost,
    total,
    savingsVsOnDemand: round2(onDemandTotal - total),
    savingsVsReserved: round2(reservedTotal - total),
    candidates,
  };
}

/**
 * Bonus feature: Break-even month where cumulative on-premise cash outlay
 * becomes cheaper than each cloud option.
 */
function calculateBreakEven(
  onPremiseServers: number,
  monthlyTotals: {
    onDemandIaaS: number;
    reservedIaaS: number;
    mixedIaaS: number;
    paas: number;
    saas: number;
  }
): BreakEvenSummary {
  const onPremiseUpfrontCost =
    onPremiseServers * ABES_RATE_CARD.onPremise.oneTimeCost;
  const onPremiseMonthlyUpkeep =
    onPremiseServers * ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep;

  function findBreakEvenMonth(cloudMonthly: number): number | null {
    const monthlyDiff = cloudMonthly - onPremiseMonthlyUpkeep;
    if (monthlyDiff <= 0) return null; // On-prem never recovers upfront capex
    const exactMonth = onPremiseUpfrontCost / monthlyDiff;
    const ceilMonth = Math.ceil(exactMonth);
    return ceilMonth <= RULE_THRESHOLDS.breakEvenMaxSearchMonths
      ? ceilMonth
      : null;
  }

  const horizonMonths = RULE_THRESHOLDS.breakEvenHorizonMonths;
  const series: BreakEvenPoint[] = [];
  for (let month = 1; month <= horizonMonths; month++) {
    series.push({
      month,
      onPremise: round2(onPremiseUpfrontCost + onPremiseMonthlyUpkeep * month),
      onDemandIaaS: round2(monthlyTotals.onDemandIaaS * month),
      reservedIaaS: round2(monthlyTotals.reservedIaaS * month),
      mixedIaaS: round2(monthlyTotals.mixedIaaS * month),
      paas: round2(monthlyTotals.paas * month),
      saas: round2(monthlyTotals.saas * month),
    });
  }

  return {
    onPremiseServers,
    onPremiseUpfrontCost: round2(onPremiseUpfrontCost),
    onPremiseMonthlyUpkeep: round2(onPremiseMonthlyUpkeep),
    vsOnDemandMonth: findBreakEvenMonth(monthlyTotals.onDemandIaaS),
    vsReservedMonth: findBreakEvenMonth(monthlyTotals.reservedIaaS),
    vsMixedMonth: findBreakEvenMonth(monthlyTotals.mixedIaaS),
    vsPaasMonth: findBreakEvenMonth(monthlyTotals.paas),
    vsSaasMonth: findBreakEvenMonth(monthlyTotals.saas),
    horizonMonths,
    series,
  };
}

function buildRecommendation(
  input: WorkloadInput,
  elasticity: ElasticitySimulation,
  costs: {
    onDemandIaaS: CostOptionBreakdown;
    paas: CostOptionBreakdown;
    saas: CostOptionBreakdown;
    list: CostOptionBreakdown[];
  }
): RecommendationResult {
  const { peakRps, peakToAvgRatio } = elasticity;
  const onDemandTotal = costs.onDemandIaaS.total;
  const paasTotal = costs.paas.total;
  const saasTotal = costs.saas.total;

  let serviceModel: RecommendationResult["serviceModel"];
  let serviceRuleId: string;
  let serviceReason: string;

  if (input.osControlNeeded) {
    serviceModel = "IaaS";
    serviceRuleId = "S1";
    serviceReason =
      "You requested OS-level control. Only IaaS provides root access for custom operating systems, kernel parameters, and daemons.";
  } else if (
    peakRps <= RULE_THRESHOLDS.lowTrafficMaxPeakRps &&
    saasTotal <= Math.min(paasTotal, onDemandTotal)
  ) {
    serviceModel = "SaaS";
    serviceRuleId = "S2";
    serviceReason = `Peak traffic is low (${peakRps} req/s ≤ ${RULE_THRESHOLDS.lowTrafficMaxPeakRps} req/s) and SaaS (${formatINR(saasTotal)}/mo) is cheaper than both PaaS (${formatINR(paasTotal)}/mo) and On-Demand IaaS (${formatINR(onDemandTotal)}/mo).`;
  } else if (peakToAvgRatio >= RULE_THRESHOLDS.burstyPeakToAvgRatio) {
    serviceModel = "PaaS";
    serviceRuleId = "S3";
    serviceReason = `Traffic is highly bursty (peak-to-average ratio ${peakToAvgRatio.toFixed(2)}× ≥ ${RULE_THRESHOLDS.burstyPeakToAvgRatio}×) without OS-level control needs, making auto-scaling PaaS the best operational fit.`;
  } else if (onDemandTotal <= paasTotal && onDemandTotal <= saasTotal) {
    serviceModel = "IaaS";
    serviceRuleId = "S4";
    serviceReason = `On-Demand IaaS (${formatINR(onDemandTotal)}/mo) delivers the lowest monthly cost compared to PaaS (${formatINR(paasTotal)}/mo) and SaaS (${formatINR(saasTotal)}/mo).`;
  } else if (paasTotal <= saasTotal) {
    serviceModel = "PaaS";
    serviceRuleId = "S5";
    serviceReason = `PaaS (${formatINR(paasTotal)}/mo) beats SaaS (${formatINR(saasTotal)}/mo) while removing VM patching and infrastructure maintenance.`;
  } else {
    serviceModel = "SaaS";
    serviceRuleId = "S6";
    serviceReason = `SaaS (${formatINR(saasTotal)}/mo) is the lowest-cost option for ${input.users} users with unlimited request capacity and zero server management.`;
  }

  let deploymentModel: RecommendationResult["deploymentModel"];
  let deploymentRuleId: string;
  let deploymentReason: string;

  if (
    input.dataOnCampus &&
    peakToAvgRatio >= RULE_THRESHOLDS.hybridPeakToAvgRatio
  ) {
    deploymentModel = "Hybrid";
    deploymentRuleId = "D1";
    deploymentReason = `Data must stay on campus, and traffic spikes sharply (${peakToAvgRatio.toFixed(2)}× peak-to-avg ≥ ${RULE_THRESHOLDS.hybridPeakToAvgRatio}×). Keep sensitive data on-premise while bursting peak traffic to the public cloud.`;
  } else if (input.dataOnCampus) {
    deploymentModel = "Private";
    deploymentRuleId = "D2";
    deploymentReason = `Data must remain on campus and traffic is relatively steady (${peakToAvgRatio.toFixed(2)}× peak-to-avg < ${RULE_THRESHOLDS.hybridPeakToAvgRatio}×), fitting a dedicated private cloud deployment.`;
  } else if (
    serviceModel === "SaaS" &&
    input.users >= RULE_THRESHOLDS.communityMinUsers &&
    input.storageGB >= RULE_THRESHOLDS.communityMinStorageGb
  ) {
    deploymentModel = "Community";
    deploymentRuleId = "D3";
    deploymentReason = `Large shared user base (${input.users} users) with ${input.storageGB} GB of shared storage and no campus-only lock-in fits a multi-institution community cloud.`;
  } else {
    deploymentModel = "Public";
    deploymentRuleId = "D4";
    deploymentReason =
      "No on-campus residency constraint applies. Public cloud maximizes elasticity, zero upfront capex, and pay-as-you-go pricing.";
  }

  const cheapest = costs.list.reduce((best, cur) =>
    cur.total < best.total ? cur : best
  );

  return {
    serviceModel,
    serviceRuleId,
    serviceReason,
    deploymentModel,
    deploymentRuleId,
    deploymentReason,
    cheapestOptionKey: cheapest.key,
    cheapestOptionLabel: cheapest.label,
    cheapestMonthlyTotal: cheapest.total,
  };
}

/**
 * Main deterministic estimator entry point.
 */
export function estimateWorkload(input: WorkloadInput): EstimateResult {
  const { selectedSize, comparison } = selectIaaSVmSize(
    input.trafficCurve,
    input.iaasSize
  );
  const vmSpec = ABES_RATE_CARD.iaas[selectedSize];

  const storageCost = round2(input.storageGB * ABES_RATE_CARD.storage.perGbMonth);
  const transferCost = round2(
    input.dataOutGB * ABES_RATE_CARD.dataTransferOut.perGb
  );

  // Elasticity & On-Demand IaaS
  const elasticity = simulateElasticity(input.trafficCurve, selectedSize);

  const onDemandIaaS: CostOptionBreakdown = {
    key: "onDemandIaaS",
    label: `On-Demand IaaS (${vmSpec.label.replace("IaaS VM ", "")})`,
    shortLabel: "On-Demand IaaS",
    compute: elasticity.elasticMonthlyCompute,
    storage: storageCost,
    transfer: transferCost,
    total: round2(elasticity.elasticMonthlyCompute + storageCost + transferCost),
    unitCount: elasticity.peakInstances,
    unitLabel: `peak VMs (${elasticity.elasticInstanceHoursPerDay} inst-hrs/day)`,
    details: `${vmSpec.label} @ ₹${vmSpec.hourlyRate}/hr × ${elasticity.elasticInstanceHoursPerDay} inst-hrs/day × 30 days`,
  };

  // Reserved IaaS (40% off, charged for all 720 hours at peak capacity)
  const reservedMonthlyCompute = round2(
    elasticity.peakInstances *
      vmSpec.hourlyRate *
      (1 - ABES_RATE_CARD.reserved.discountRate) *
      ABES_RATE_CARD.reserved.billedHoursPerMonth
  );
  const reservedIaaS: CostOptionBreakdown = {
    key: "reservedIaaS",
    label: `Reserved IaaS (${vmSpec.label.replace("IaaS VM ", "")})`,
    shortLabel: "Reserved IaaS",
    compute: reservedMonthlyCompute,
    storage: storageCost,
    transfer: transferCost,
    total: round2(reservedMonthlyCompute + storageCost + transferCost),
    unitCount: elasticity.peakInstances,
    unitLabel: "reserved VMs (720 hrs)",
    details: `${elasticity.peakInstances} × ₹${(
      vmSpec.hourlyRate *
      (1 - ABES_RATE_CARD.reserved.discountRate)
    ).toFixed(2)}/hr (40% off) × 720 hrs`,
  };

  // Bonus: Mixed plan (Reserved base + On-Demand peak)
  const mixedPlan = calculateMixedPlan(
    input.trafficCurve,
    selectedSize,
    storageCost,
    transferCost,
    onDemandIaaS.total,
    reservedIaaS.total
  );
  const mixedIaaS: CostOptionBreakdown = {
    key: "mixedIaaS",
    label: "Mixed Plan (Reserved + On-Demand)",
    shortLabel: "Mixed IaaS",
    compute: mixedPlan.computeTotal,
    storage: storageCost,
    transfer: transferCost,
    total: mixedPlan.total,
    unitCount: mixedPlan.optimalReservedBase,
    unitLabel: `${mixedPlan.optimalReservedBase} reserved + burst up to ${mixedPlan.peakInstances}`,
    details: `${mixedPlan.optimalReservedBase} reserved base + on-demand burst for peak hours`,
  };

  // PaaS
  const paasNeededByHour = input.trafficCurve.map((rps) =>
    calculateInstancesNeeded(rps, ABES_RATE_CARD.paas.capacityRps)
  );
  const paasPeakInstances = Math.max(...paasNeededByHour);
  const paasInstHrsPerDay = paasNeededByHour.reduce((a, b) => a + b, 0);
  const paasCompute = round2(
    paasInstHrsPerDay *
      ABES_RATE_CARD.paas.hourlyRate *
      SYSTEM_PARAMETERS.daysPerMonth
  );
  const paas: CostOptionBreakdown = {
    key: "paas",
    label: "PaaS App Instances",
    shortLabel: "PaaS",
    compute: paasCompute,
    storage: storageCost,
    transfer: transferCost,
    total: round2(paasCompute + storageCost + transferCost),
    unitCount: paasPeakInstances,
    unitLabel: `peak instances (${paasInstHrsPerDay} inst-hrs/day)`,
    details: `${ABES_RATE_CARD.paas.capacityRps} req/s each @ ₹${ABES_RATE_CARD.paas.hourlyRate}/hr × ${paasInstHrsPerDay} inst-hrs/day × 30 days`,
  };

  // SaaS (₹150 per user/mo, unlimited capacity; storage & transfer bundled)
  const saasCompute = round2(input.users * ABES_RATE_CARD.saas.monthlyPerUser);
  const saas: CostOptionBreakdown = {
    key: "saas",
    label: "SaaS Subscription",
    shortLabel: "SaaS",
    compute: saasCompute,
    storage: 0,
    transfer: 0,
    total: saasCompute,
    unitCount: input.users,
    unitLabel: "users (unlimited req/s)",
    details: `${input.users} users × ₹${ABES_RATE_CARD.saas.monthlyPerUser}/user/mo (storage & egress bundled)`,
  };

  // On-Premise (= VM Large capacity 400 req/s, ₹2,40,000 over 36 mo + ₹3,000/mo power & upkeep)
  const onPremiseServers = calculateInstancesNeeded(
    elasticity.peakRps,
    ABES_RATE_CARD.onPremise.capacityRps
  );
  const monthlyAmortizedHardware =
    (ABES_RATE_CARD.onPremise.oneTimeCost /
      ABES_RATE_CARD.onPremise.amortizationMonths) *
    onPremiseServers;
  const monthlyUpkeep =
    ABES_RATE_CARD.onPremise.monthlyPowerAndUpkeep * onPremiseServers;
  const onPremiseCompute = round2(monthlyAmortizedHardware + monthlyUpkeep);
  const onPremise: CostOptionBreakdown = {
    key: "onPremise",
    label: "On-Premise Servers",
    shortLabel: "On-Premise",
    compute: onPremiseCompute,
    storage: 0,
    transfer: 0,
    total: onPremiseCompute,
    unitCount: onPremiseServers,
    unitLabel: `server${onPremiseServers > 1 ? "s" : ""} (400 req/s each)`,
    details: `${onPremiseServers} × (₹2,40,000÷36 + ₹3,000 power/upkeep)/mo (local storage/LAN)`,
  };

  const costList = [
    onDemandIaaS,
    reservedIaaS,
    mixedIaaS,
    paas,
    saas,
    onPremise,
  ];

  const breakEven = calculateBreakEven(onPremiseServers, {
    onDemandIaaS: onDemandIaaS.total,
    reservedIaaS: reservedIaaS.total,
    mixedIaaS: mixedIaaS.total,
    paas: paas.total,
    saas: saas.total,
  });

  const recommendation = buildRecommendation(input, elasticity, {
    onDemandIaaS,
    paas,
    saas,
    list: costList,
  });

  return {
    input,
    parametersUsed: {
      targetUtilisation: SYSTEM_PARAMETERS.targetUtilisation,
      minInstances: SYSTEM_PARAMETERS.minInstances,
      scaleUpDelayHours: SYSTEM_PARAMETERS.scaleUpDelayHours,
      hoursPerMonth: SYSTEM_PARAMETERS.hoursPerMonth,
      daysPerMonth: SYSTEM_PARAMETERS.daysPerMonth,
    },
    iaasComparison: comparison,
    costs: {
      onDemandIaaS,
      reservedIaaS,
      mixedIaaS,
      paas,
      saas,
      onPremise,
      list: costList,
    },
    elasticity,
    mixedPlan,
    breakEven,
    recommendation,
  };
}
