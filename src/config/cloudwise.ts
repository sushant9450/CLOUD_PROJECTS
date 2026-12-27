/**
 * SINGLE SOURCE OF TRUTH for CloudWise (Problem 2 · Cloud Hackathon 2026)
 *
 * Every system parameter, rate-card value, preset workload, and decision rule
 * lives in this file so it is effortless to inspect and update (e.g. live viva edit).
 */

export const STUDENT_INFO = {
  projectName: "CloudWise",
  fullName: "Your Full Name", // TODO: Replace with your full name
  rollNo: process.env.STUDENT_ROLL_NO || "2300320100000", // TODO: Replace with your university roll number
  section: "CSE 1", // TODO: Replace with your section (CSE 1, CSE 2, CSE 3, CSE AIML, CSE DS)
  problemNumber: 2,
  problemName: "CloudWise",
  college: "ABES Engineering College, Ghaziabad",
  course: "Fundamental Cloud Computing (25VA302)",
} as const;

/**
 * Page 1 System Parameters — keep exact hackathon values here.
 */
export const SYSTEM_PARAMETERS = {
  /** Target CPU/load utilisation per instance (0.70 = 70%) */
  targetUtilisation: 0.7,
  /** Minimum running instances at every hour of the day */
  minInstances: 1,
  /** Hours before a newly launched instance starts serving traffic */
  scaleUpDelayHours: 1,
  /** Billing window for a standard 30-day month */
  hoursPerDay: 24,
  daysPerMonth: 30,
  hoursPerMonth: 720,
} as const;

/**
 * Page 1 Fictional ABES Cloud Rate Card (all currency in INR ₹)
 */
export const ABES_RATE_CARD = {
  currency: "INR",
  currencySymbol: "₹",
  iaas: {
    small: {
      id: "small",
      label: "IaaS VM Small",
      specs: "2 vCPU, 4 GB RAM",
      vcpu: 2,
      ramGb: 4,
      hourlyRate: 4,
      capacityRps: 100,
    },
    medium: {
      id: "medium",
      label: "IaaS VM Medium",
      specs: "4 vCPU, 8 GB RAM",
      vcpu: 4,
      ramGb: 8,
      hourlyRate: 8,
      capacityRps: 200,
    },
    large: {
      id: "large",
      label: "IaaS VM Large",
      specs: "8 vCPU, 16 GB RAM",
      vcpu: 8,
      ramGb: 16,
      hourlyRate: 16,
      capacityRps: 400,
    },
  },
  reserved: {
    /** 40% discount off on-demand hourly rate */
    discountRate: 0.4,
    /** Charged for all 720 hours of the month */
    billedHoursPerMonth: 720,
  },
  paas: {
    label: "PaaS App Instance",
    hourlyRate: 6,
    capacityRps: 150,
  },
  saas: {
    label: "SaaS Subscription",
    monthlyPerUser: 150,
    capacityLabel: "Unlimited",
  },
  onPremise: {
    label: "On-Premise Server (= VM Large)",
    oneTimeCost: 240000,
    amortizationMonths: 36,
    monthlyPowerAndUpkeep: 3000,
    capacityRps: 400,
  },
  storage: {
    label: "Cloud Storage",
    perGbMonth: 2,
  },
  dataTransferOut: {
    label: "Data Transfer Out",
    perGb: 5,
  },
} as const;

export type IaaSSizeKey = keyof typeof ABES_RATE_CARD.iaas;

export interface WorkloadTemplate {
  id: string;
  name: string;
  tagline: string;
  users: number;
  storageGB: number;
  dataOutGB: number;
  osControlNeeded: boolean;
  dataOnCampus: boolean;
  iaasSize: "auto" | IaaSSizeKey;
  trafficCurve: number[]; // 24 hourly req/s values (00:00 to 23:00)
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: "college-erp",
    name: "College ERP",
    tagline: "High daytime campus traffic, exam-result spikes, data residency",
    users: 800,
    storageGB: 250,
    dataOutGB: 180,
    osControlNeeded: false,
    dataOnCampus: true,
    iaasSize: "auto",
    trafficCurve: [
      12, 8, 6, 5, 6, 15, 35, 90, 210, 380, 420, 390,
      260, 340, 460, 410, 320, 180, 110, 85, 60, 40, 25, 16,
    ],
  },
  {
    id: "food-delivery",
    name: "Food Delivery",
    tagline: "Sharp lunch (12–14h) and dinner (19–22h) demand surges",
    users: 350,
    storageGB: 120,
    dataOutGB: 450,
    osControlNeeded: false,
    dataOnCampus: false,
    iaasSize: "auto",
    trafficCurve: [
      30, 15, 10, 8, 10, 18, 35, 70, 110, 95, 140, 310,
      540, 580, 290, 150, 130, 220, 410, 660, 620, 440, 210, 85,
    ],
  },
  {
    id: "edtech-quiz",
    name: "EdTech Live Quiz",
    tagline: "Extreme burstiness during scheduled evening tests",
    users: 200,
    storageGB: 80,
    dataOutGB: 220,
    osControlNeeded: false,
    dataOnCampus: false,
    iaasSize: "auto",
    trafficCurve: [
      15, 10, 8, 8, 10, 15, 25, 45, 70, 85, 90, 75,
      65, 80, 95, 110, 180, 420, 680, 720, 310, 120, 45, 25,
    ],
  },
  {
    id: "gpu-ml-sandbox",
    name: "Incubation Dev/API Platform",
    tagline: "Custom Linux packages and kernel tuning needed by engineering team",
    users: 45,
    storageGB: 500,
    dataOutGB: 300,
    osControlNeeded: true,
    dataOnCampus: false,
    iaasSize: "auto",
    trafficCurve: [
      40, 35, 30, 28, 30, 35, 55, 90, 160, 220, 240, 230,
      190, 215, 250, 245, 220, 175, 130, 105, 85, 70, 55, 45,
    ],
  },
  {
    id: "startup-crm",
    name: "Small Startup CRM",
    tagline: "Low steady traffic and small team — classic SaaS fit",
    users: 18,
    storageGB: 40,
    dataOutGB: 25,
    osControlNeeded: false,
    dataOnCampus: false,
    iaasSize: "auto",
    trafficCurve: [
      2, 2, 1, 1, 1, 2, 4, 6, 12, 18, 20, 19,
      14, 17, 19, 18, 15, 10, 6, 4, 3, 2, 2, 2,
    ],
  },
];

export interface DecisionRuleSpec {
  id: string;
  category: "Service Model" | "Deployment Model";
  priority: number;
  condition: string;
  recommendation: string;
  rationale: string;
}

/**
 * Single source of truth for BOTH the recommendation engine logic and
 * the transparent "/how-we-decide" documentation page.
 */
export const DECISION_RULES: DecisionRuleSpec[] = [
  {
    id: "S1",
    category: "Service Model",
    priority: 1,
    condition: "OS-level control is required (osControlNeeded = true)",
    recommendation: "IaaS",
    rationale:
      "Only IaaS gives root/OS-level access for custom kernels, system daemons, or specialized software stacks.",
  },
  {
    id: "S2",
    category: "Service Model",
    priority: 2,
    condition: "Peak traffic ≤ 20 req/s AND SaaS total ≤ min(PaaS, On-Demand IaaS)",
    recommendation: "SaaS",
    rationale:
      "For light workloads where per-user subscription beats managed compute, SaaS eliminates server maintenance entirely.",
  },
  {
    id: "S3",
    category: "Service Model",
    priority: 3,
    condition: "Peak-to-average traffic ratio ≥ 2.2 AND no OS-level control needed",
    recommendation: "PaaS",
    rationale:
      "Highly bursty workloads benefit from PaaS auto-scaling without paying ops overhead to patch and manage VMs.",
  },
  {
    id: "S4",
    category: "Service Model",
    priority: 4,
    condition: "On-Demand IaaS monthly cost ≤ PaaS AND ≤ SaaS",
    recommendation: "IaaS",
    rationale:
      "When raw VM instances yield the lowest bill on the ABES rate card, IaaS provides the best cost efficiency.",
  },
  {
    id: "S5",
    category: "Service Model",
    priority: 5,
    condition: "PaaS monthly cost ≤ SaaS",
    recommendation: "PaaS",
    rationale:
      "PaaS reduces infrastructure management while staying cheaper than a per-user SaaS license.",
  },
  {
    id: "S6",
    category: "Service Model",
    priority: 6,
    condition: "Otherwise (SaaS is lowest total monthly cost)",
    recommendation: "SaaS",
    rationale:
      "SaaS offers unlimited request capacity with predictable per-user pricing and zero operational overhead.",
  },
  {
    id: "D1",
    category: "Deployment Model",
    priority: 1,
    condition: "Data must stay on campus AND peak-to-average ratio ≥ 2.0",
    recommendation: "Hybrid",
    rationale:
      "Keep regulated or sensitive campus data on-premise (private) while bursting stateless traffic spikes to public cloud.",
  },
  {
    id: "D2",
    category: "Deployment Model",
    priority: 2,
    condition: "Data must stay on campus (steady load, ratio < 2.0)",
    recommendation: "Private",
    rationale:
      "On-campus residency with predictable traffic is best served by dedicated private cloud infrastructure.",
  },
  {
    id: "D3",
    category: "Deployment Model",
    priority: 3,
    condition: "Recommended model is SaaS, users ≥ 150, AND storage ≥ 200 GB",
    recommendation: "Community",
    rationale:
      "Large multi-group academic or partner teams with shared compliance requirements fit a community cloud.",
  },
  {
    id: "D4",
    category: "Deployment Model",
    priority: 4,
    condition: "Otherwise (no on-campus restriction)",
    recommendation: "Public",
    rationale:
      "Public cloud maximizes elasticity, pay-as-you-go economics, and zero upfront hardware investment.",
  },
];

export const RULE_THRESHOLDS = {
  lowTrafficMaxPeakRps: 20,
  burstyPeakToAvgRatio: 2.2,
  hybridPeakToAvgRatio: 2.0,
  communityMinUsers: 150,
  communityMinStorageGb: 200,
  breakEvenHorizonMonths: 48,
  breakEvenMaxSearchMonths: 60,
} as const;
