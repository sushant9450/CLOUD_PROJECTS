import type { IaaSSizeKey } from "@/config/cloudwise";

export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  name: string;
  description?: string;
  users: number;
  trafficCurve: number[]; // Length 24, req/s for hours 00..23
  storageGB: number;
  dataOutGB: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  iaasSize: "auto" | IaaSSizeKey;
}

export interface CostOptionBreakdown {
  key:
    | "onDemandIaaS"
    | "reservedIaaS"
    | "mixedIaaS"
    | "paas"
    | "saas"
    | "onPremise";
  label: string;
  shortLabel: string;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  details: string;
  unitCount?: number;
  unitLabel?: string;
}

export interface HourlyElasticityPoint {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  fixedPeakInstances: number;
  effectiveCapacityRps: number;
  isSlaBreach: boolean;
  deficitInstances: number;
  deficitRps: number;
  hourlyOnDemandCost: number;
  hourlyFixedPeakCost: number;
}

export interface SlaBreachEvent {
  hour: number;
  label: string;
  rps: number;
  neededInstances: number;
  activeInstances: number;
  deficitInstances: number;
  deficitRps: number;
}

export interface ElasticitySimulation {
  vmSizeUsed: IaaSSizeKey;
  vmLabel: string;
  vmCapacityRps: number;
  vmHourlyRate: number;
  usableCapacityPerInstanceRps: number;
  peakRps: number;
  avgRps: number;
  minRps: number;
  peakToAvgRatio: number;
  peakInstances: number;
  elasticInstanceHoursPerDay: number;
  fixedInstanceHoursPerDay: number;
  overProvisioningWastePct: number;
  elasticMonthlyCompute: number;
  fixedPeakMonthlyCompute: number;
  moneySavedByScaling: number;
  moneySavedByScalingPct: number;
  slaBreachHoursCount: number;
  slaBreaches: SlaBreachEvent[];
  hourly: HourlyElasticityPoint[];
}

export interface MixedPlanCandidate {
  reservedBase: number;
  reservedCost: number;
  onDemandBurstCost: number;
  computeTotal: number;
}

export interface MixedPlanResult {
  vmSizeUsed: IaaSSizeKey;
  optimalReservedBase: number;
  peakInstances: number;
  reservedMonthlyCompute: number;
  onDemandBurstMonthlyCompute: number;
  computeTotal: number;
  storage: number;
  transfer: number;
  total: number;
  savingsVsOnDemand: number;
  savingsVsReserved: number;
  candidates: MixedPlanCandidate[];
}

export interface BreakEvenPoint {
  month: number;
  onPremise: number;
  onDemandIaaS: number;
  reservedIaaS: number;
  mixedIaaS: number;
  paas: number;
  saas: number;
}

export interface BreakEvenSummary {
  onPremiseServers: number;
  onPremiseUpfrontCost: number;
  onPremiseMonthlyUpkeep: number;
  vsOnDemandMonth: number | null;
  vsReservedMonth: number | null;
  vsMixedMonth: number | null;
  vsPaasMonth: number | null;
  vsSaasMonth: number | null;
  horizonMonths: number;
  series: BreakEvenPoint[];
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  serviceRuleId: string;
  serviceReason: string;
  deploymentModel: DeploymentModel;
  deploymentRuleId: string;
  deploymentReason: string;
  cheapestOptionKey: CostOptionBreakdown["key"];
  cheapestOptionLabel: string;
  cheapestMonthlyTotal: number;
}

export interface IaaSSizeComparisonItem {
  size: IaaSSizeKey;
  label: string;
  hourlyRate: number;
  capacityRps: number;
  peakInstances: number;
  onDemandMonthlyCompute: number;
  reservedMonthlyCompute: number;
  selected: boolean;
}

export interface EstimateResult {
  input: WorkloadInput;
  parametersUsed: {
    targetUtilisation: number;
    minInstances: number;
    scaleUpDelayHours: number;
    hoursPerMonth: number;
    daysPerMonth: number;
  };
  iaasComparison: IaaSSizeComparisonItem[];
  costs: {
    onDemandIaaS: CostOptionBreakdown;
    reservedIaaS: CostOptionBreakdown;
    mixedIaaS: CostOptionBreakdown;
    paas: CostOptionBreakdown;
    saas: CostOptionBreakdown;
    onPremise: CostOptionBreakdown;
    list: CostOptionBreakdown[];
  };
  elasticity: ElasticitySimulation;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenSummary;
  recommendation: RecommendationResult;
}

export interface SavedScenario {
  id: string;
  name: string;
  description: string | null;
  input: WorkloadInput;
  estimate: EstimateResult;
  createdAt: string;
}
