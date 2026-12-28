export type IssueStatus =
  | "REPORTED"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "PENDING_CITIZEN_VOTE"
  | "ESCALATED"
  | "RED_FLAGGED"
  | "REOPENED"
  | "CLOSED"
  | "DISCARDED";

export type Priority = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";

export interface Department {
  id: string;
  code: string;
  name: string;
  shortName: string;
  headName: string;
  headEmail: string;
  headPhone: string;
  district: string;
  officesCount: number;
  activeIssues: number;
  resolvedThisMonth: number;
  slaCompliance: number;
  avgResolutionHours: number;
  escalationCount: number;
  status: "ACTIVE" | "REVIEW" | "DEGRADED";
  budgetUtilizedPct: number;
  categories: string[];
  color: string;
}

export interface Office {
  id: string;
  code: string;
  name: string;
  departmentCode: string;
  departmentName: string;
  district: string;
  zone: string;
  type: "WARD_OFFICE" | "DIVISIONAL_PWD" | "NHAI_PIU" | "DISCOM_SUB" | "GRAM_PANCHAYAT";
  headName: string;
  headEmail: string;
  headPhone: string;
  officersCount: number;
  activeIssues: number;
  slaCompliance: number;
  avgHours: number;
  overdueCount: number;
  lat: number;
  lng: number;
  issueScope: string[];
  coverageArea: string;
  status: "ACTIVE" | "ON_WATCH";
}

export interface FieldOfficer {
  id: string;
  employeeId: string;
  name: string;
  role: "Junior Engineer (JE)" | "Sub-Officer" | "Ward Inspector" | "Lineman Supervisor";
  officeId: string;
  officeName: string;
  deptCode: string;
  phone: string;
  email: string;
  status: "ON_DUTY" | "IN_TRANSIT" | "ON_SITE" | "OFF_DUTY";
  assignedCount: number;
  completedMonth: number;
  slaRate: number;
  avgCheckInMin: number;
  lastLocation: string;
  lastPing: string;
  lat: number;
  lng: number;
  batteryPct: number;
  geofencePassRate: number;
}

export interface IssueItem {
  id: string;
  semanticId: string;
  title: string;
  description: string;
  category: string;
  deptCode: string;
  deptName: string;
  officeId: string;
  officeName: string;
  ward: string;
  district: string;
  address: string;
  lat: number;
  lng: number;
  status: IssueStatus;
  priority: Priority;
  aiConfidence: number;
  aiModel: string;
  aiAssetHint: string;
  aiModeration: "PASS" | "FLAGGED";
  citizenName: string;
  supporters: number;
  assignedToId?: string;
  assignedToName?: string;
  reportedAt: string;
  slaDeadline: string;
  slaRemainingHours: number;
  socialMediaEscalated: boolean;
  thumbnail: string;
  afterThumbnail?: string;
  citizenVotesUp?: number;
  citizenVotesDown?: number;
  geofenceDistanceM?: number;
}

export interface TransferRequest {
  id: string;
  issueSemanticId: string;
  issueTitle: string;
  fromOffice: string;
  fromDept: string;
  toOffice: string;
  toDept: string;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  dependencyType: "JURISDICTION" | "UTILITY_CLEARANCE" | "NHAI_HANDOVER" | "STRUCTURAL";
}

export interface AIAuditLog {
  id: string;
  timestamp: string;
  semanticId: string;
  stage: "REKOGNITION_GATE" | "SEMANTIC_CACHE" | "BEDROCK_CLAUDE" | "GEMINI_FAILOVER" | "GIS_ROUTING" | "AUTO_TWEET_CHECK";
  model: string;
  latencyMs: number;
  confidence: number;
  prediction: string;
  outcome: "ROUTED" | "FAILOVER_OK" | "CACHE_HIT" | "FLAGGED" | "OVERRIDDEN";
  humanOverrideBy?: string;
  costUsd: number;
}

export const DEPARTMENTS: Department[] = [
  {
    id: "d-pwd",
    code: "PWD",
    name: "Public Works & Roads",
    shortName: "PWD Roads",
    headName: "Rajeshwar Kulkarni",
    headEmail: "r.kulkarni@jansetu.gov.in",
    headPhone: "+91 98201 44102",
    district: "Mumbai Suburban",
    officesCount: 14,
    activeIssues: 128,
    resolvedThisMonth: 412,
    slaCompliance: 91.4,
    avgResolutionHours: 18.6,
    escalationCount: 9,
    status: "ACTIVE",
    budgetUtilizedPct: 74,
    categories: ["Potholes", "Road Cave-in", "Footpath", "Speed Breakers"],
    color: "#2563EB",
  },
  {
    id: "d-wat",
    code: "WAT",
    name: "Water Supply & Sewerage",
    shortName: "Water & Sewer",
    headName: "Dr. Meenakshi Deshmukh",
    headEmail: "m.deshmukh@jansetu.gov.in",
    headPhone: "+91 98203 77812",
    district: "Mumbai Suburban",
    officesCount: 11,
    activeIssues: 84,
    resolvedThisMonth: 329,
    slaCompliance: 88.2,
    avgResolutionHours: 14.2,
    escalationCount: 12,
    status: "REVIEW",
    budgetUtilizedPct: 68,
    categories: ["Pipeline Leak", "No Water Supply", "Sewer Overflow", "Contamination"],
    color: "#0284C7",
  },
  {
    id: "d-swm",
    code: "SWM",
    name: "Solid Waste Management",
    shortName: "Sanitation",
    headName: "Anilrao Pawar",
    headEmail: "a.pawar@jansetu.gov.in",
    headPhone: "+91 98192 55301",
    district: "Mumbai Suburban",
    officesCount: 18,
    activeIssues: 96,
    resolvedThisMonth: 814,
    slaCompliance: 94.8,
    avgResolutionHours: 8.4,
    escalationCount: 4,
    status: "ACTIVE",
    budgetUtilizedPct: 81,
    categories: ["Garbage Dump", "Dead Animal", "Drain Desilting", "Overflowing Bin"],
    color: "#059669",
  },
  {
    id: "d-elc",
    code: "ELC",
    name: "Street Lighting & Electrical",
    shortName: "Electrical",
    headName: "Sunita Nair",
    headEmail: "s.nair@jansetu.gov.in",
    headPhone: "+91 98211 90441",
    district: "Mumbai Suburban",
    officesCount: 9,
    activeIssues: 63,
    resolvedThisMonth: 271,
    slaCompliance: 86.5,
    avgResolutionHours: 22.1,
    escalationCount: 14,
    status: "DEGRADED",
    budgetUtilizedPct: 62,
    categories: ["Streetlight Out", "Exposed Cable", "Transformer Fault", "Signal Outage"],
    color: "#D97706",
  },
  {
    id: "d-nhai",
    code: "NHAI",
    name: "National Highways Corridor",
    shortName: "NHAI Corridor",
    headName: "Vikramjit Singh",
    headEmail: "v.singh@jansetu.gov.in",
    headPhone: "+91 98200 11890",
    district: "Mumbai Suburban",
    officesCount: 4,
    activeIssues: 31,
    resolvedThisMonth: 88,
    slaCompliance: 93.1,
    avgResolutionHours: 16.9,
    escalationCount: 3,
    status: "ACTIVE",
    budgetUtilizedPct: 79,
    categories: ["Expressway Pothole", "Divider Damage", "Highway Drainage", "Signage"],
    color: "#4F46E5",
  },
];

export const OFFICES: Office[] = [
  {
    id: "MUM_KW",
    code: "MUM_KW",
    name: "Andheri K-West Ward Office",
    departmentCode: "PWD",
    departmentName: "Public Works & Roads",
    district: "Mumbai Suburban",
    zone: "Zone IV (Western)",
    type: "WARD_OFFICE",
    headName: "Priya Sharma",
    headEmail: "priya.sharma@jansetu.gov.in",
    headPhone: "+91 98204 33112",
    officersCount: 16,
    activeIssues: 34,
    slaCompliance: 93.6,
    avgHours: 15.2,
    overdueCount: 2,
    lat: 19.1286,
    lng: 72.8358,
    issueScope: ["Potholes", "Footpath Repair", "Ward Internal Roads", "Manhole Covers"],
    coverageArea: "Andheri West, Versova, Lokhandwala, DN Nagar",
    status: "ACTIVE",
  },
  {
    id: "MUM_KE",
    code: "MUM_KE",
    name: "Andheri K-East Divisional Office",
    departmentCode: "PWD",
    departmentName: "Public Works & Roads",
    district: "Mumbai Suburban",
    zone: "Zone IV (Western)",
    type: "DIVISIONAL_PWD",
    headName: "Sandeep Joshi",
    headEmail: "s.joshi@jansetu.gov.in",
    headPhone: "+91 98207 44198",
    officersCount: 14,
    activeIssues: 41,
    slaCompliance: 84.9,
    avgHours: 23.4,
    overdueCount: 6,
    lat: 19.1155,
    lng: 72.8697,
    issueScope: ["Arterial Roads", "Culverts", "Flyover Surface", "Stormwater Gutters"],
    coverageArea: "MIDC, Chakala, Marol, Jogeshwari East",
    status: "ON_WATCH",
  },
  {
    id: "MUM_HW",
    code: "MUM_HW",
    name: "Bandra H-West Ward Office",
    departmentCode: "PWD",
    departmentName: "Public Works & Roads",
    district: "Mumbai Suburban",
    zone: "Zone III (Central-West)",
    type: "WARD_OFFICE",
    headName: "Kavita Rane",
    headEmail: "k.rane@jansetu.gov.in",
    headPhone: "+91 98199 67231",
    officersCount: 12,
    activeIssues: 22,
    slaCompliance: 96.2,
    avgHours: 11.8,
    overdueCount: 0,
    lat: 19.0607,
    lng: 72.8362,
    issueScope: ["Potholes", "Cobblestone Paving", "Pedestrian Crossings", "Curb Ramps"],
    coverageArea: "Bandra West, Pali Hill, Khar West, Santacruz West",
    status: "ACTIVE",
  },
  {
    id: "MUM_PN",
    code: "MUM_PN",
    name: "Malad P-North Sub-Office",
    departmentCode: "WAT",
    departmentName: "Water Supply & Sewerage",
    district: "Mumbai Suburban",
    zone: "Zone IV (North)",
    type: "WARD_OFFICE",
    headName: "Ramesh Gaitonde",
    headEmail: "r.gaitonde@jansetu.gov.in",
    headPhone: "+91 98212 51092",
    officersCount: 18,
    activeIssues: 29,
    slaCompliance: 89.4,
    avgHours: 14.5,
    overdueCount: 3,
    lat: 19.1874,
    lng: 72.8484,
    issueScope: ["Main Pipeline Burst", "Low Pressure", "Sewer Choke", "Valve Replacement"],
    coverageArea: "Malad West, Malwani, Marve Road, Mindspace",
    status: "ACTIVE",
  },
  {
    id: "NHAI_WEH",
    code: "NHAI_WEH",
    name: "WEH NHAI Project Unit-2",
    departmentCode: "NHAI",
    departmentName: "National Highways Corridor",
    district: "Mumbai Suburban",
    zone: "Corridor North-South",
    type: "NHAI_PIU",
    headName: "Col. Arvind Mehta",
    headEmail: "a.mehta@jansetu.gov.in",
    headPhone: "+91 98201 00984",
    officersCount: 9,
    activeIssues: 14,
    slaCompliance: 94.1,
    avgHours: 16.0,
    overdueCount: 1,
    lat: 19.1411,
    lng: 72.8562,
    issueScope: ["Expressway Cracks", "Median Barriers", "Service Road Junctions"],
    coverageArea: "Western Express Highway (Bandra to Dahisar)",
    status: "ACTIVE",
  },
  {
    id: "DISCOM_AW",
    code: "DISCOM_AW",
    name: "Adani/DISCOM Andheri Sub-Div",
    departmentCode: "ELC",
    departmentName: "Street Lighting & Electrical",
    district: "Mumbai Suburban",
    zone: "Zone IV (Western)",
    type: "DISCOM_SUB",
    headName: "Nikhil Patwardhan",
    headEmail: "n.patwardhan@jansetu.gov.in",
    headPhone: "+91 98208 22819",
    officersCount: 11,
    activeIssues: 27,
    slaCompliance: 81.3,
    avgHours: 24.7,
    overdueCount: 5,
    lat: 19.1363,
    lng: 72.8277,
    issueScope: ["LED Streetlights", "High-Mast Poles", "Junction Box Hazards", "Underground Cables"],
    coverageArea: "Oshiwara, Four Bungalows, Yari Road, JP Road",
    status: "ON_WATCH",
  },
];

export const FIELD_OFFICERS: FieldOfficer[] = [
  {
    id: "je-01",
    employeeId: "JS-JE-4012",
    name: "Rohan Verma",
    role: "Junior Engineer (JE)",
    officeId: "MUM_KW",
    officeName: "Andheri K-West Ward Office",
    deptCode: "PWD",
    phone: "+91 98201 77231",
    email: "rohan.verma@jansetu.gov.in",
    status: "ON_SITE",
    assignedCount: 5,
    completedMonth: 38,
    slaRate: 96.4,
    avgCheckInMin: 22,
    lastLocation: "JP Road, Near DN Nagar Metro",
    lastPing: "2 mins ago",
    lat: 19.1241,
    lng: 72.8325,
    batteryPct: 84,
    geofencePassRate: 100,
  },
  {
    id: "je-02",
    employeeId: "JS-JE-4019",
    name: "Sneha Sawant",
    role: "Junior Engineer (JE)",
    officeId: "MUM_KW",
    officeName: "Andheri K-West Ward Office",
    deptCode: "PWD",
    phone: "+91 98209 11245",
    email: "sneha.sawant@jansetu.gov.in",
    status: "IN_TRANSIT",
    assignedCount: 4,
    completedMonth: 31,
    slaRate: 94.1,
    avgCheckInMin: 27,
    lastLocation: "Link Road, Lokhandwala Back Rd",
    lastPing: "4 mins ago",
    lat: 19.1398,
    lng: 72.8289,
    batteryPct: 68,
    geofencePassRate: 97,
  },
  {
    id: "je-03",
    employeeId: "JS-SO-2104",
    name: "Mahesh Chavan",
    role: "Sub-Officer",
    officeId: "MUM_KW",
    officeName: "Andheri K-West Ward Office",
    deptCode: "PWD",
    phone: "+91 98194 88120",
    email: "mahesh.chavan@jansetu.gov.in",
    status: "ON_DUTY",
    assignedCount: 6,
    completedMonth: 29,
    slaRate: 87.5,
    avgCheckInMin: 39,
    lastLocation: "Versova Village Main Rd",
    lastPing: "11 mins ago",
    lat: 19.1319,
    lng: 72.8142,
    batteryPct: 52,
    geofencePassRate: 92,
  },
  {
    id: "je-04",
    employeeId: "JS-JE-4088",
    name: "Fatima Shaikh",
    role: "Ward Inspector",
    officeId: "MUM_KE",
    officeName: "Andheri K-East Divisional Office",
    deptCode: "PWD",
    phone: "+91 98205 66290",
    email: "fatima.shaikh@jansetu.gov.in",
    status: "ON_SITE",
    assignedCount: 7,
    completedMonth: 42,
    slaRate: 92.8,
    avgCheckInMin: 19,
    lastLocation: "Chakala Junction, Andheri-Kurla Rd",
    lastPing: "1 min ago",
    lat: 19.1117,
    lng: 72.8632,
    batteryPct: 91,
    geofencePassRate: 98,
  },
  {
    id: "je-05",
    employeeId: "JS-EL-5120",
    name: "Pravin More",
    role: "Lineman Supervisor",
    officeId: "DISCOM_AW",
    officeName: "Adani/DISCOM Andheri Sub-Div",
    deptCode: "ELC",
    phone: "+91 98202 33018",
    email: "pravin.more@jansetu.gov.in",
    status: "OFF_DUTY",
    assignedCount: 2,
    completedMonth: 24,
    slaRate: 84.0,
    avgCheckInMin: 44,
    lastLocation: "Four Bungalows Depot",
    lastPing: "3 hrs ago",
    lat: 19.1265,
    lng: 72.8245,
    batteryPct: 100,
    geofencePassRate: 95,
  },
];

export const ISSUES: IssueItem[] = [
  {
    id: "iss-1",
    semanticId: "MUM-KW-PWD-2026-00418",
    title: "Deep crater pothole outside DN Nagar Metro Gate 2",
    description:
      "Large 1.2m wide pothole collecting rainwater right at the bus bay turn, causing two-wheelers to swerve into oncoming traffic.",
    category: "Potholes",
    deptCode: "PWD",
    deptName: "Public Works & Roads",
    officeId: "MUM_KW",
    officeName: "Andheri K-West Ward Office",
    ward: "Ward K-West",
    district: "Mumbai Suburban",
    address: "JP Road, Opp. DN Nagar Metro Gate 2, Andheri West",
    lat: 19.1243,
    lng: 72.8318,
    status: "ESCALATED",
    priority: "CRITICAL",
    aiConfidence: 97.4,
    aiModel: "Claude 3 Haiku (Bedrock)",
    aiAssetHint: "Municipal Arterial Road",
    aiModeration: "PASS",
    citizenName: "Aditi Kulkarni",
    supporters: 42,
    assignedToId: "je-01",
    assignedToName: "Rohan Verma",
    reportedAt: "2026-12-27 08:15",
    slaDeadline: "2026-12-28 16:15",
    slaRemainingHours: 1.4,
    socialMediaEscalated: true,
    thumbnail: "https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?w=600&q=80",
    geofenceDistanceM: 12,
  },
  {
    id: "iss-2",
    semanticId: "MUM-KW-PWD-2026-00421",
    title: "Collapsed concrete footpath slab near Infiniti Mall",
    description:
      "Two adjoining pedestrian footpath slabs have caved in over a stormwater culvert creating a tripping hazard for seniors.",
    category: "Footpath",
    deptCode: "PWD",
    deptName: "Public Works & Roads",
    officeId: "MUM_KW",
    officeName: "Andheri K-West Ward Office",
    ward: "Ward K-West",
    district: "Mumbai Suburban",
    address: "New Link Road, Oshiwara, Andheri West",
    lat: 19.1414,
    lng: 72.8311,
    status: "IN_PROGRESS",
    priority: "HIGH",
    aiConfidence: 94.1,
    aiModel: "Claude 3 Haiku (Bedrock)",
    aiAssetHint: "Pedestrian Footpath Slab",
    aiModeration: "PASS",
    citizenName: "Siddharth Rao",
    supporters: 19,
    assignedToId: "je-02",
    assignedToName: "Sneha Sawant",
    reportedAt: "2026-12-27 11:40",
    slaDeadline: "2026-12-29 11:40",
    slaRemainingHours: 20.8,
    socialMediaEscalated: false,
    thumbnail: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=600&q=80",
    geofenceDistanceM: 18,
  },
  {
    id: "iss-3",
    semanticId: "MUM-KW-PWD-2026-00425",
    title: "Damaged storm drain grating at Lokhandwala Circle",
    description:
      "Broken cast-iron grating partially submerged near the crosswalk. Needs urgent replacement before evening peak.",
    category: "Road Cave-in",
    deptCode: "PWD",
    deptName: "Public Works & Roads",
    officeId: "MUM_KW",
    officeName: "Andheri K-West Ward Office",
    ward: "Ward K-West",
    district: "Mumbai Suburban",
    address: "Lokhandwala Circle, Andheri West",
    lat: 19.1381,
    lng: 72.8256,
    status: "PENDING_CITIZEN_VOTE",
    priority: "HIGH",
    aiConfidence: 92.8,
    aiModel: "Gemini 2.0 Flash (Failover)",
    aiAssetHint: "Stormwater Grating",
    aiModeration: "PASS",
    citizenName: "Neha Bhatia",
    supporters: 27,
    assignedToId: "je-01",
    assignedToName: "Rohan Verma",
    reportedAt: "2026-12-26 14:20",
    slaDeadline: "2026-12-28 02:20",
    slaRemainingHours: 0,
    socialMediaEscalated: false,
    thumbnail: "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=600&q=80",
    afterThumbnail: "https://images.unsplash.com/photo-1590496793929-36417d3117de?w=600&q=80",
    citizenVotesUp: 18,
    citizenVotesDown: 3,
    geofenceDistanceM: 9,
  },
  {
    id: "iss-4",
    semanticId: "MUM-KE-PWD-2026-00429",
    title: "Severe road subsidence near Chakala Metro flyover",
    description:
      "Asphalt settlement of ~6 inches spanning two lanes. Heavy congestion reported during morning commute.",
    category: "Road Cave-in",
    deptCode: "PWD",
    deptName: "Public Works & Roads",
    officeId: "MUM_KE",
    officeName: "Andheri K-East Divisional Office",
    ward: "Ward K-East",
    district: "Mumbai Suburban",
    address: "Andheri-Kurla Rd, Chakala, Andheri East",
    lat: 19.1112,
    lng: 72.8617,
    status: "REPORTED",
    priority: "CRITICAL",
    aiConfidence: 96.1,
    aiModel: "Claude 3 Haiku (Bedrock)",
    aiAssetHint: "Divisional Highway Connector",
    aiModeration: "PASS",
    citizenName: "Omkar Patil",
    supporters: 64,
    reportedAt: "2026-12-28 09:05",
    slaDeadline: "2026-12-28 21:05",
    slaRemainingHours: 6.2,
    socialMediaEscalated: false,
    thumbnail: "https://images.unsplash.com/photo-1584467541268-b040f83be3fd?w=600&q=80",
  },
  {
    id: "iss-5",
    semanticId: "MUM-PN-WAT-2026-00431",
    title: "Clean water pipeline burst flooding Marve Road",
    description:
      "Continuous high-pressure leak from main distribution valve wasting thousands of liters since 6 AM.",
    category: "Pipeline Leak",
    deptCode: "WAT",
    deptName: "Water Supply & Sewerage",
    officeId: "MUM_PN",
    officeName: "Malad P-North Sub-Office",
    ward: "Ward P-North",
    district: "Mumbai Suburban",
    address: "Marve Road, Near Orlem Church, Malad West",
    lat: 19.1892,
    lng: 72.8421,
    status: "ASSIGNED",
    priority: "CRITICAL",
    aiConfidence: 98.2,
    aiModel: "Claude 3 Haiku (Bedrock)",
    aiAssetHint: "Trunk Water Main",
    aiModeration: "PASS",
    citizenName: "Farhan Qureshi",
    supporters: 51,
    assignedToId: "je-04",
    assignedToName: "Fatima Shaikh",
    reportedAt: "2026-12-28 06:45",
    slaDeadline: "2026-12-28 18:45",
    slaRemainingHours: 3.9,
    socialMediaEscalated: true,
    thumbnail: "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=600&q=80",
  },
  {
    id: "iss-6",
    semanticId: "MUM-AW-ELC-2026-00434",
    title: "Dark stretch of 8 LED streetlights near Yari Road",
    description:
      "Entire 250m stretch unlit since 2 days; safety hazard for evening commuters and school students.",
    category: "Streetlight Out",
    deptCode: "ELC",
    deptName: "Street Lighting & Electrical",
    officeId: "DISCOM_AW",
    officeName: "Adani/DISCOM Andheri Sub-Div",
    ward: "Ward K-West",
    district: "Mumbai Suburban",
    address: "Yari Road, Versova, Andheri West",
    lat: 19.1332,
    lng: 72.8159,
    status: "RED_FLAGGED",
    priority: "MEDIUM",
    aiConfidence: 61.3,
    aiModel: "Gemini 2.0 Flash (Failover)",
    aiAssetHint: "Streetlight Pole Cluster",
    aiModeration: "FLAGGED",
    citizenName: "Unknown Reporter",
    supporters: 3,
    reportedAt: "2026-12-27 21:10",
    slaDeadline: "2026-12-29 21:10",
    slaRemainingHours: 30.3,
    socialMediaEscalated: false,
    thumbnail: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=600&q=80",
  },
];

export const TRANSFERS: TransferRequest[] = [
  {
    id: "tr-101",
    issueSemanticId: "MUM-KW-PWD-2026-00412",
    issueTitle: "Highway ramp pothole at WEH Jogeshwari merge",
    fromOffice: "Andheri K-West Ward Office",
    fromDept: "PWD",
    toOffice: "WEH NHAI Project Unit-2",
    toDept: "NHAI",
    reason: "GPS coordinate falls inside NHAI expressway right-of-way corridor polygon (12m inside boundary).",
    requestedBy: "Priya Sharma",
    requestedAt: "2026-12-28 10:22",
    status: "PENDING",
    dependencyType: "NHAI_HANDOVER",
  },
  {
    id: "tr-102",
    issueSemanticId: "MUM-KW-PWD-2026-00409",
    issueTitle: "Sunken road patch above exposed HT cable trench",
    fromOffice: "Andheri K-West Ward Office",
    fromDept: "PWD",
    toOffice: "Adani/DISCOM Andheri Sub-Div",
    toDept: "ELC",
    reason: "Road resurfacing blocked until underground high-tension cable duct is certified safe.",
    requestedBy: "Rohan Verma (JE)",
    requestedAt: "2026-12-27 17:45",
    status: "PENDING",
    dependencyType: "UTILITY_CLEARANCE",
  },
  {
    id: "tr-103",
    issueSemanticId: "MUM-KE-PWD-2026-00395",
    issueTitle: "Waterlogged culvert under Saki Naka junction",
    fromOffice: "Andheri K-East Divisional Office",
    fromDept: "PWD",
    toOffice: "Malad P-North Sub-Office",
    toDept: "WAT",
    reason: "Requires stormwater chamber valve desilting before asphalt patch can hold.",
    requestedBy: "Sandeep Joshi",
    requestedAt: "2026-12-26 14:05",
    status: "APPROVED",
    dependencyType: "JURISDICTION",
  },
];

export const AI_AUDIT_LOGS: AIAuditLog[] = [
  {
    id: "log-901",
    timestamp: "14:48:12",
    semanticId: "MUM-KW-PWD-2026-00418",
    stage: "BEDROCK_CLAUDE",
    model: "anthropic.claude-3-haiku",
    latencyMs: 1120,
    confidence: 97.4,
    prediction: "PWD / Municipal Arterial Road → MUM_KW",
    outcome: "ROUTED",
    costUsd: 0.0004,
  },
  {
    id: "log-902",
    timestamp: "14:46:03",
    semanticId: "MUM-KW-PWD-2026-00425",
    stage: "GEMINI_FAILOVER",
    model: "gemini-2.0-flash",
    latencyMs: 890,
    confidence: 92.8,
    prediction: "PWD / Stormwater Grating → MUM_KW",
    outcome: "FAILOVER_OK",
    costUsd: 0.0002,
  },
  {
    id: "log-903",
    timestamp: "14:41:55",
    semanticId: "MUM-AW-ELC-2026-00434",
    stage: "REKOGNITION_GATE",
    model: "amazon-rekognition-v3",
    latencyMs: 420,
    confidence: 61.3,
    prediction: "Low civic scene confidence / duplicate pHash",
    outcome: "FLAGGED",
    costUsd: 0.001,
  },
  {
    id: "log-904",
    timestamp: "14:38:19",
    semanticId: "MUM-PN-WAT-2026-00431",
    stage: "SEMANTIC_CACHE",
    model: "dynamodb-phash-ttl",
    latencyMs: 18,
    confidence: 98.2,
    prediction: "WAT / Trunk Water Main → MUM_PN",
    outcome: "CACHE_HIT",
    costUsd: 0.0,
  },
  {
    id: "log-905",
    timestamp: "14:32:07",
    semanticId: "MUM-KW-PWD-2026-00412",
    stage: "GIS_ROUTING",
    model: "turf-in-memory-v6",
    latencyMs: 9,
    confidence: 99.1,
    prediction: "Corridor overlap detected → NHAI_WEH",
    outcome: "OVERRIDDEN",
    humanOverrideBy: "Priya Sharma",
    costUsd: 0.0,
  },
  {
    id: "log-906",
    timestamp: "14:25:44",
    semanticId: "MUM-KW-PWD-2026-00418",
    stage: "AUTO_TWEET_CHECK",
    model: "sla-guardian-py311",
    latencyMs: 310,
    confidence: 100.0,
    prediction: "Tier-4 escalation posted (idempotent flag set)",
    outcome: "ROUTED",
    costUsd: 0.0,
  },
];

export const SLA_TREND_DATA = [
  { month: "Jul", pwd: 84, wat: 80, swm: 90, elc: 79, target: 90 },
  { month: "Aug", pwd: 86, wat: 83, swm: 91, elc: 81, target: 90 },
  { month: "Sep", pwd: 88, wat: 85, swm: 93, elc: 83, target: 90 },
  { month: "Oct", pwd: 89, wat: 84, swm: 94, elc: 82, target: 90 },
  { month: "Nov", pwd: 90, wat: 87, swm: 94, elc: 85, target: 90 },
  { month: "Dec", pwd: 91, wat: 88, swm: 95, elc: 86, target: 90 },
];

export const DAILY_VOLUME_DATA = [
  { day: "Mon", incoming: 68, resolved: 62 },
  { day: "Tue", incoming: 74, resolved: 71 },
  { day: "Wed", incoming: 82, resolved: 76 },
  { day: "Thu", incoming: 65, resolved: 69 },
  { day: "Fri", incoming: 91, resolved: 84 },
  { day: "Sat", incoming: 54, resolved: 58 },
  { day: "Sun", incoming: 41, resolved: 44 },
];
