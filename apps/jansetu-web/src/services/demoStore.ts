import { haversineMeters } from "../hooks/useGeolocation";
import type {
  AuthTokenResponse,
  AuthUser,
  BallotDetails,
  DepartmentCode,
  DeptAnalyticsData,
  FraudQueueItem,
  GeoJsonPinCollection,
  GisJurisdictionResponse,
  IssueDetail,
  JurisdictionDirectoryRow,
  KillSwitchState,
  MediaStatusResponse,
  MediaType,
  OtpSendResponse,
  PresignUploadResponse,
  RoutingPreviewResponse,
  ScoreboardData,
  SlaBenchmarkConfig,
  TeamOfficer,
  VoteCastResponse,
  WorkOrderItem,
} from "../types/api";
import { CIVIC_CATEGORIES } from "../constants/categories";

export function isBackendConfigured(): boolean {
  const url = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (!url) return false;
  if (url.includes("jansetu-demo.execute-api") || url.includes("<YOUR_API_ID>")) {
    return false;
  }
  return true;
}

function makeCorrError(
  statusCode: number,
  errorCode: string,
  message: string,
  details?: string,
  data?: unknown
) {
  return {
    statusCode,
    code: errorCode,
    message,
    details,
    correlationId: `corr-${Math.random().toString(16).slice(2, 10)}-demo`,
    data,
  };
}

function svgDataUrl(bg1: string, bg2: string, title: string, subtitle: string, badge: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <rect x="28" y="28" width="210" height="36" rx="18" fill="rgba(15,23,42,0.75)"/>
    <text x="46" y="51" font-family="Inter, sans-serif" font-size="14" font-weight="700" fill="#F8FAFC">${badge}</text>
    <path d="M0 300 Q240 260 440 310 T800 285 L800 450 L0 450 Z" fill="rgba(15,23,42,0.45)"/>
    <text x="36" y="365" font-family="Inter, sans-serif" font-size="28" font-weight="700" fill="#FFFFFF">${title}</text>
    <text x="36" y="402" font-family="monospace" font-size="16" fill="#CBD5E1">${subtitle}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const PHOTO_POTHOLE_BEFORE = svgDataUrl(
  "#475569",
  "#1E293B",
  "Deep Pothole (>15cm) • MG Road",
  "BEFORE • 19.1198, 72.8465 • EXIF Stripped WebP",
  "BEFORE • CITIZEN LIVE"
);
const PHOTO_POTHOLE_AFTER = svgDataUrl(
  "#065F46",
  "#0F172A",
  "Cold-Mix Asphalt Compacted",
  "AFTER • 1.2m Geofence Verified • JE Santosh Jadhav",
  "AFTER • GEOFENCED 1.2m"
);
const PHOTO_WATER_BEFORE = svgDataUrl(
  "#0369A1",
  "#0F172A",
  "Reported Water Leakage • Kurla",
  "BEFORE • 19.0689, 72.8791",
  "BEFORE • CITIZEN LIVE"
);
const PHOTO_WATER_SITE = svgDataUrl(
  "#64748B",
  "#334155",
  "On-Site Inspection: Private Wash Runoff",
  "RED FLAG PROOF • 8.4m Geofence • JE Manoj Kamble",
  "ON-SITE • NO DEFECT"
);
const PHOTO_DRAIN_BEFORE = svgDataUrl(
  "#92400E",
  "#1E293B",
  "Storm-Water Drain Overflow",
  "REOPENED • Citizen Rejection 75%",
  "BEFORE • REOPENED"
);
const PHOTO_GARBAGE_BEFORE = svgDataUrl(
  "#14532D",
  "#0F172A",
  "Overflowing Community Bin",
  "REPORTED • Link Road Andheri West",
  "BEFORE • LIVE CAMERA"
);
const PHOTO_RURAL_CULVERT = svgDataUrl(
  "#78350F",
  "#1E293B",
  "Washed-Out Village Culvert (PMGSY)",
  "Barad GP • Phaltan Block • Satara ZP",
  "RURAL • LIVE CAMERA"
);

const now = Date.now();
const hrs = (h: number) => new Date(now + h * 3600 * 1000).toISOString();

const INITIAL_ISSUES: IssueDetail[] = [
  {
    semanticIssueId: "MUM-KW-RD-2026-0042",
    status: "PENDING_CITIZEN_VOTE",
    category: "Roads & Bridges",
    departmentCode: "RD",
    subcategory: "Deep Pothole (>15cm)",
    severity: "HIGH",
    description:
      "Deep waterlogged crater near Navrang Cinema bus stop causing two-wheeler skids during evening traffic.",
    reportedAddress: "Near Navrang Cinema, MG Road, Andheri West, Mumbai",
    latitude: 19.119842,
    longitude: 72.846512,
    hierarchyType: "URBAN",
    districtName: "Mumbai Suburban (BMC)",
    responsibleOffice: "Ward K-West Municipal Office",
    officeId: "MUM_KW",
    resolutionSource: "GIS_EXACT",
    aiConfidenceScore: 0.94,
    aiEstimatedHours: 48,
    aiResolutionDeadline: hrs(14),
    offHoursPaused: false,
    recurrenceCount: 1,
    previousClosedId: "MUM-KW-RD-2025-0812",
    dlpFlagged: true,
    supportCount: 14,
    evidenceCount: 3,
    mergedDuplicatesCount: 2,
    hasCurrentUserSupported: false,
    createdAt: hrs(-34),
    viewedAt: hrs(-32),
    delegatedToName: "JE Santosh Jadhav",
    beforeMedia: {
      type: "IMAGE",
      url: PHOTO_POTHOLE_BEFORE,
      thumbnail: PHOTO_POTHOLE_BEFORE,
    },
    afterMedia: {
      type: "IMAGE",
      url: PHOTO_POTHOLE_AFTER,
      thumbnail: PHOTO_POTHOLE_AFTER,
      submittedBy: "JE Santosh Jadhav",
      submittedAt: hrs(-10),
      geofenceDistanceMeters: 1.2,
      resolutionNotes:
        "Pothole filled with cold-mix asphalt and compacted with 1-ton vibratory roller.",
    },
    evidenceClips: [
      {
        id: "ev_1",
        mediaType: "IMAGE",
        url: PHOTO_POTHOLE_BEFORE,
        thumbnailUrl: PHOTO_POTHOLE_BEFORE,
        caption: "Waterlogged crater during evening peak traffic.",
        timestamp: hrs(-29),
      },
      {
        id: "ev_2",
        mediaType: "IMAGE",
        url: svgDataUrl(
          "#334155",
          "#0F172A",
          "Wide Angle • Traffic Bottleneck",
          "Added via Live Camera • 22m from pin",
          "CORROBORATION #2"
        ),
        thumbnailUrl: svgDataUrl(
          "#334155",
          "#0F172A",
          "Wide Angle • Traffic Bottleneck",
          "Added via Live Camera • 22m from pin",
          "CORROBORATION #2"
        ),
        caption: "Auto-rickshaws forced into oncoming lane.",
        timestamp: hrs(-25),
      },
    ],
    voting: {
      votingDeadline: hrs(38),
      totalVotesCast: 10,
      votesYes: 8,
      votesNo: 2,
      currentApprovalRate: 80.0,
    },
    timeline: [
      { status: "REPORTED", actor: "Verified Citizen", timestamp: hrs(-34) },
      {
        status: "VIEWED_BY_HEADS",
        actor: "CE Sunil Desai & AMC Dr. Sneha Kulkarni",
        timestamp: hrs(-32),
      },
      {
        status: "WORK_ASSIGNED",
        actor: "AMC Dr. Sneha Kulkarni → JE Santosh Jadhav",
        timestamp: hrs(-31),
      },
      {
        status: "PENDING_CITIZEN_VOTE",
        actor: "JE Santosh Jadhav (1.2m Geofence)",
        timestamp: hrs(-10),
      },
    ],
    socialMediaPostUrl: "https://x.com/JanSetuOfficial/status/1892401928371",
    notificationsDispatchedTo: [
      "Chief Engineer (Roads) Sunil Desai",
      "Ward K-West AMC Dr. Sneha Kulkarni",
    ],
  },
  {
    semanticIssueId: "MUM-KW-DS-2026-0012",
    status: "REOPENED",
    category: "Drainage & Sewerage",
    departmentCode: "DS",
    subcategory: "Uncovered Storm Drain / Overflow",
    severity: "CRITICAL",
    description:
      "Uncovered storm-water drain near SV Road junction overflowing after evening rain; previous dirt patch washed out.",
    reportedAddress: "SV Road Junction, Near Andheri Station West, Mumbai",
    latitude: 19.1181,
    longitude: 72.8453,
    hierarchyType: "URBAN",
    districtName: "Mumbai Suburban (BMC)",
    responsibleOffice: "Ward K-West Municipal Office",
    officeId: "MUM_KW",
    resolutionSource: "GIS_EXACT",
    aiConfidenceScore: 0.96,
    aiEstimatedHours: 18,
    aiResolutionDeadline: hrs(6),
    supportCount: 28,
    evidenceCount: 4,
    mergedDuplicatesCount: 3,
    hasCurrentUserSupported: false,
    createdAt: hrs(-62),
    viewedAt: hrs(-60),
    delegatedToName: "JE Santosh Jadhav",
    beforeMedia: {
      type: "IMAGE",
      url: PHOTO_DRAIN_BEFORE,
      thumbnail: PHOTO_DRAIN_BEFORE,
    },
    afterMedia: null,
    evidenceClips: [],
    voting: {
      votingDeadline: hrs(-2),
      totalVotesCast: 12,
      votesYes: 3,
      votesNo: 9,
      currentApprovalRate: 25.0,
    },
    timeline: [
      { status: "REPORTED", actor: "Verified Citizen", timestamp: hrs(-62) },
      { status: "PENDING_CITIZEN_VOTE", actor: "Ward K-West Engineering", timestamp: hrs(-18) },
      {
        status: "REOPENED",
        actor: "Citizen Majority Rejected (75% Still Broken)",
        timestamp: hrs(-2),
      },
    ],
    socialMediaPostUrl: "https://x.com/JanSetuOfficial/status/1892405552101",
  },
  {
    semanticIssueId: "MUM-KW-SW-2026-0088",
    status: "REPORTED",
    category: "Solid Waste Management",
    departmentCode: "SW",
    subcategory: "Overflowing Community Dumpster",
    severity: "MEDIUM",
    description:
      "Municipal compactor bin overflowing onto Link Road footpath for 19 hours without pickup.",
    reportedAddress: "Opposite Citi Mall, New Link Road, Andheri West",
    latitude: 19.1362,
    longitude: 72.8304,
    hierarchyType: "URBAN",
    districtName: "Mumbai Suburban (BMC)",
    responsibleOffice: "Ward K-West Municipal Office",
    officeId: "MUM_KW",
    resolutionSource: "GIS_EXACT",
    aiConfidenceScore: 0.91,
    aiEstimatedHours: 12,
    aiResolutionDeadline: hrs(3),
    offHoursPaused: true,
    supportCount: 7,
    evidenceCount: 1,
    mergedDuplicatesCount: 0,
    hasCurrentUserSupported: false,
    createdAt: hrs(-19),
    viewedAt: null, // Triggers 18h+ Unviewed warning!
    beforeMedia: {
      type: "IMAGE",
      url: PHOTO_GARBAGE_BEFORE,
      thumbnail: PHOTO_GARBAGE_BEFORE,
    },
    afterMedia: null,
    evidenceClips: [],
    timeline: [{ status: "REPORTED", actor: "Verified Citizen", timestamp: hrs(-19) }],
  },
  {
    semanticIssueId: "MUM-NH48-RD-2026-0004",
    status: "WORK_ASSIGNED",
    category: "Roads & Bridges",
    departmentCode: "RD",
    subcategory: "Highway Expansion Joint Crack",
    severity: "HIGH",
    description:
      "Broken concrete expansion joint on Western Express Highway northbound lane near Gundavali.",
    reportedAddress: "Western Express Highway (NH-48), Near Gundavali Metro, Mumbai",
    latitude: 19.1152,
    longitude: 72.8551,
    hierarchyType: "URBAN",
    districtName: "Mumbai Suburban (NHAI Corridor)",
    responsibleOffice: "NHAI Project Implementation Unit (WEH)",
    officeId: "MUM_NH48",
    resolutionSource: "GIS_EXACT",
    aiConfidenceScore: 0.93,
    aiEstimatedHours: 48,
    aiResolutionDeadline: hrs(28),
    supportCount: 49, // 1 away from CRITICAL bump!
    evidenceCount: 5,
    mergedDuplicatesCount: 4,
    hasCurrentUserSupported: false,
    createdAt: hrs(-20),
    viewedAt: hrs(-18),
    delegatedToName: "JE Vikram Sawant",
    beforeMedia: {
      type: "IMAGE",
      url: PHOTO_POTHOLE_BEFORE,
      thumbnail: PHOTO_POTHOLE_BEFORE,
    },
    afterMedia: null,
    evidenceClips: [],
    timeline: [
      { status: "REPORTED", actor: "Verified Citizen", timestamp: hrs(-20) },
      { status: "WORK_ASSIGNED", actor: "CE Sunil Desai → JE Vikram Sawant", timestamp: hrs(-17) },
    ],
  },
  {
    semanticIssueId: "MUM-L-WS-2026-0019",
    status: "RED_FLAGGED",
    category: "Water Supply",
    departmentCode: "WS",
    subcategory: "Suspected Pipeline Leak",
    severity: "HIGH",
    description:
      "Water flooding outside commercial complex gate near LBS Marg Kurla.",
    reportedAddress: "LBS Marg, Near Phoenix Marketcity, Kurla West (Ward L)",
    latitude: 19.0865,
    longitude: 72.8891,
    hierarchyType: "URBAN",
    districtName: "Mumbai Suburban (BMC)",
    responsibleOffice: "Ward L Municipal Office (Kurla)",
    officeId: "MUM_L",
    resolutionSource: "GIS_EXACT",
    aiConfidenceScore: 0.87,
    aiEstimatedHours: 24,
    aiResolutionDeadline: hrs(10),
    supportCount: 2,
    evidenceCount: 1,
    mergedDuplicatesCount: 0,
    hasCurrentUserSupported: false,
    createdAt: hrs(-14),
    viewedAt: hrs(-12),
    beforeMedia: {
      type: "IMAGE",
      url: PHOTO_WATER_BEFORE,
      thumbnail: PHOTO_WATER_BEFORE,
    },
    afterMedia: null,
    evidenceClips: [],
    timeline: [
      { status: "REPORTED", actor: "Verified Citizen", timestamp: hrs(-14) },
      { status: "RED_FLAGGED", actor: "JE Manoj Kamble (Water Supply)", timestamp: hrs(-4) },
    ],
    redFlag: {
      reasonCode: "NO_DEFECT_FOUND",
      explanation:
        "Inspected site physically. Water runoff originates from a private commercial car-wash hose; municipal main is completely intact.",
      flaggedByOfficerName: "JE Manoj Kamble",
      flaggedAt: hrs(-4),
      onSiteProofUrl: PHOTO_WATER_SITE,
      officerLatitude: 19.08654,
      officerLongitude: 72.88913,
      geofenceDistanceMeters: 8.4,
    },
  },
  {
    semanticIssueId: "MUM-KW-EL-2026-0011",
    status: "WORK_IN_PROGRESS",
    category: "Street Lighting & Electrical",
    departmentCode: "EL",
    subcategory: "Streetlight Pole Blackout",
    severity: "MEDIUM",
    description: "Four consecutive LED streetlight poles non-functional near Lokhandwala Back Road.",
    reportedAddress: "Lokhandwala Back Road, Ward K-West, Mumbai",
    latitude: 19.1419,
    longitude: 72.8266,
    hierarchyType: "URBAN",
    districtName: "Mumbai Suburban (BMC)",
    responsibleOffice: "MSEDCL / Adani Utility Sub-Division",
    officeId: "MUM_KW",
    resolutionSource: "GIS_EXACT",
    aiConfidenceScore: 0.89,
    aiEstimatedHours: 36,
    aiResolutionDeadline: hrs(20),
    offHoursPaused: true,
    supportCount: 11,
    evidenceCount: 2,
    mergedDuplicatesCount: 1,
    hasCurrentUserSupported: false,
    createdAt: hrs(-16),
    viewedAt: hrs(-14),
    delegatedToName: "JE Rohan Kulkarni",
    beforeMedia: {
      type: "IMAGE",
      url: svgDataUrl("#1E293B", "#020617", "Dark Streetlight Stretch", "EL-02 • Ward K-West", "BEFORE • NIGHT"),
      thumbnail: svgDataUrl("#1E293B", "#020617", "Dark Streetlight Stretch", "EL-02 • Ward K-West", "BEFORE • NIGHT"),
    },
    afterMedia: null,
    evidenceClips: [],
    timeline: [
      { status: "REPORTED", actor: "Verified Citizen", timestamp: hrs(-16) },
      { status: "WORK_IN_PROGRESS", actor: "Utility Sub-Division Crew", timestamp: hrs(-8) },
    ],
  },
  {
    semanticIssueId: "SAT-PH-RD-2026-0008",
    status: "REPORTED",
    category: "Roads & Bridges",
    departmentCode: "RD",
    subcategory: "Washed-Out Rural Culvert (PMGSY)",
    severity: "CRITICAL",
    description:
      "Village link road culvert collapsed after heavy rain blocking sugarcane tractor movement.",
    reportedAddress: "Barad Gram Panchayat Road, Phaltan Taluka, Satara District",
    latitude: 17.9912,
    longitude: 74.4321,
    hierarchyType: "RURAL",
    districtName: "Satara Zilla Parishad",
    responsibleOffice: "Phaltan Block / Satara ZP Rural Works",
    officeId: "SAT_PH",
    resolutionSource: "GIS_EXACT",
    aiConfidenceScore: 0.92,
    aiEstimatedHours: 168,
    aiResolutionDeadline: hrs(144),
    supportCount: 19,
    evidenceCount: 2,
    mergedDuplicatesCount: 1,
    hasCurrentUserSupported: false,
    createdAt: hrs(-24),
    viewedAt: hrs(-20),
    beforeMedia: {
      type: "IMAGE",
      url: PHOTO_RURAL_CULVERT,
      thumbnail: PHOTO_RURAL_CULVERT,
    },
    afterMedia: null,
    evidenceClips: [],
    timeline: [{ status: "REPORTED", actor: "Verified Rural Citizen", timestamp: hrs(-24) }],
    notificationsDispatchedTo: [
      "Executive Engineer (Rural Roads) Satara ZP",
      "Block Development Officer (Phaltan Block)",
    ],
  },
];

const INITIAL_OFFICERS: TeamOfficer[] = [
  {
    officerId: "off_santosh_jadhav_je",
    name: "JE Santosh Jadhav",
    designation: "Junior Engineer (Roads)",
    departmentCode: "RD",
    officeId: "MUM_KW",
    officeName: "Ward K-West Municipal Office",
    activeAssignedCount: 3,
  },
  {
    officerId: "off_vikram_sawant_je",
    name: "JE Vikram Sawant",
    designation: "Junior Engineer (Roads & Highways)",
    departmentCode: "RD",
    officeId: "MUM_KW",
    officeName: "Ward K-West Municipal Office",
    activeAssignedCount: 5,
  },
  {
    officerId: "off_manoj_kamble_je",
    name: "JE Manoj Kamble",
    designation: "Junior Engineer (Water Supply)",
    departmentCode: "WS",
    officeId: "MUM_L",
    officeName: "Ward L Municipal Office (Kurla)",
    activeAssignedCount: 2,
  },
  {
    officerId: "off_rohan_kulkarni_je",
    name: "JE Rohan Kulkarni",
    designation: "Junior Engineer (Drainage & Electrical)",
    departmentCode: "DS",
    officeId: "MUM_KW",
    officeName: "Ward K-West Municipal Office",
    activeAssignedCount: 4,
  },
];

const INITIAL_DIRECTORY: JurisdictionDirectoryRow[] = [
  {
    officeId: "MUM_KW",
    districtCode: "MUM",
    districtName: "Mumbai Suburban",
    officeName: "Ward K-West Municipal Office (Andheri W)",
    hierarchyType: "URBAN",
    deptHeadName: "CE Sunil Desai",
    officeHeadName: "AMC Dr. Sneha Kulkarni, IAS",
    deptHandle: "@mybmcroads",
    commissionerHandle: "@IADNMC_Mumbai",
    mlaHandle: "@MLAChandivali",
    corporatorHandle: "@CorpWardKW",
    ministerHandle: "@CMOMaharashtra",
  },
  {
    officeId: "MUM_NH48",
    districtCode: "MUM",
    districtName: "Mumbai Suburban",
    officeName: "NHAI Project Implementation Unit (WEH)",
    hierarchyType: "URBAN",
    deptHeadName: "CE Sunil Desai",
    officeHeadName: "PD Rajesh Verma (NHAI)",
    deptHandle: "@NHAI_Official",
    commissionerHandle: "@nitin_gadkari",
    mlaHandle: "@MLAAdheriE",
    corporatorHandle: "@MMRDAOfficial",
    ministerHandle: "@MORTHIndia",
  },
  {
    officeId: "MUM_L",
    districtCode: "MUM",
    districtName: "Mumbai Suburban",
    officeName: "Ward L Municipal Office (Kurla)",
    hierarchyType: "URBAN",
    deptHeadName: "Hydraulic Eng. A. Deshmukh",
    officeHeadName: "AMC P. Shinde",
    deptHandle: "@mybmcWater",
    commissionerHandle: "@IADNMC_Mumbai",
    mlaHandle: "@MLAKurla",
    corporatorHandle: "@CorpWardL",
    ministerHandle: "@CMOMaharashtra",
  },
  {
    officeId: "SAT_PH",
    districtCode: "SAT",
    districtName: "Satara District",
    officeName: "Phaltan Block / Barad Gram Panchayat",
    hierarchyType: "RURAL",
    deptHeadName: "EE Rural Roads (Satara ZP)",
    officeHeadName: "BDO Phaltan Panchayat Samiti",
    deptHandle: "@SataraZP",
    commissionerHandle: "@CollectorSatara",
    mlaHandle: "@MLAPhaltan",
    corporatorHandle: "@BaradGramPanchayat",
    ministerHandle: "@RDDMaharashtra",
  },
];

const INITIAL_SLA_BENCHMARKS: SlaBenchmarkConfig[] = [
  { code: "DS-01", label: "Open Manhole", departmentCode: "DS", severity: "CRITICAL", hours: 4 },
  { code: "EL-01", label: "Live Hanging Electric Wire", departmentCode: "EL", severity: "CRITICAL", hours: 2 },
  { code: "RD-01", label: "Deep Pothole (>15cm)", departmentCode: "RD", severity: "HIGH", hours: 48 },
  { code: "WS-01", label: "Water Main Pipeline Burst", departmentCode: "WS", severity: "HIGH", hours: 24 },
  { code: "SW-01", label: "Overflowing Garbage Bin", departmentCode: "SW", severity: "MEDIUM", hours: 12 },
  { code: "EN-01", label: "Footpath Encroachment", departmentCode: "EN", severity: "LOW", hours: 240 },
];

// Mutable runtime demo state persisted in memory across navigation
let issuesState: IssueDetail[] = structuredClone(INITIAL_ISSUES);
const mediaPreviewCache = new Map<string, { url: string; type: MediaType }>();
const otpSessions = new Map<string, { phone: string; otp: string }>();
const citizenVotesMap = new Map<string, "YES_FIXED" | "STILL_BROKEN">();
let killSwitchState: KillSwitchState = {
  paused: false,
  reason: "Normal SLA enforcement active",
  updatedAt: hrs(-5),
  updatedBy: "Ankita Mehta (ADMIN)",
  districtHourlyPostsUsed: 3,
  districtHourlyPostsCap: 10,
};
let directoryRows = structuredClone(INITIAL_DIRECTORY);
let slaBenchmarks = structuredClone(INITIAL_SLA_BENCHMARKS);

export function getDemoUserFromStorage(): AuthUser | null {
  try {
    const raw = localStorage.getItem("jansetu_user_session");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export async function demoSendCitizenOtp(phoneNumber: string): Promise<OtpSendResponse> {
  const cleaned = phoneNumber.trim();
  if (!/^\+91\d{10}$/.test(cleaned)) {
    throw makeCorrError(400, "INVALID_PHONE", "Enter a valid 10-digit Indian mobile number (+91).");
  }
  const sessionToken = `sess_otp_${Math.random().toString(16).slice(2, 10)}`;
  otpSessions.set(sessionToken, { phone: cleaned, otp: "482910" });
  return {
    sessionToken,
    expiresInSeconds: 300,
    resendAvailableInSeconds: 30,
    demoOtpHint: "482910",
  };
}

export async function demoVerifyCitizenOtp(
  sessionToken: string,
  otpCode: string
): Promise<AuthTokenResponse> {
  const sess = otpSessions.get(sessionToken);
  if (!sess && otpCode !== "482910") {
    throw makeCorrError(400, "INVALID_OTP", "OTP session expired or invalid. Use 482910 in demo mode.");
  }
  if (otpCode.trim().length !== 6) {
    throw makeCorrError(400, "INVALID_OTP", "Please enter the 6-digit OTP.");
  }
  const suffix = sess?.phone.slice(-4) ?? "2345";
  return {
    accessToken: `demo_jwt_citizen_${suffix}`,
    expiresIn: 86400,
    user: {
      userId: `usr_citizen_${suffix}`,
      role: "CITIZEN",
      reputationScore: 100,
    },
  };
}

export async function demoOfficerLogin(
  email: string,
  password: string,
  mfaCode?: string
): Promise<AuthTokenResponse> {
  if (!email.trim() || !password.trim()) {
    throw makeCorrError(400, "VALIDATION_ERROR", "Email and password are required.");
  }
  if (mfaCode && mfaCode.length !== 6) {
    throw makeCorrError(400, "INVALID_MFA", "MFA code must be 6 digits.");
  }
  const lower = email.toLowerCase();
  if (lower.includes("ankita") || lower.includes("admin")) {
    return {
      accessToken: "demo_jwt_admin_ankita",
      expiresIn: 86400,
      officer: {
        officerId: "off_ankita_mehta_admin",
        name: "Ankita Mehta",
        designation: "Central Fraud Moderator & Platform Admin",
        role: "ADMIN",
        departmentCode: "RD",
        officeId: "ALL_OFFICES",
        jurisdictionType: "URBAN",
        districtCode: "MUM",
      },
    };
  }
  if (lower.includes("sneha") || lower.includes("amc") || lower.includes("office")) {
    return {
      accessToken: "demo_jwt_office_sneha",
      expiresIn: 86400,
      officer: {
        officerId: "off_sneha_kulkarni_amc",
        name: "Dr. Sneha Kulkarni, IAS",
        designation: "Assistant Municipal Commissioner (Ward K-West)",
        role: "OFFICE_HEAD",
        departmentCode: "RD",
        officeId: "MUM_KW",
        jurisdictionType: "URBAN",
        districtCode: "MUM",
      },
    };
  }
  if (lower.includes("santosh") || lower.includes("je")) {
    return {
      accessToken: "demo_jwt_je_santosh",
      expiresIn: 86400,
      officer: {
        officerId: "off_santosh_jadhav_je",
        name: "JE Santosh Jadhav",
        designation: "Junior Engineer (Roads — Ward K-West)",
        role: "FIELD_JE",
        departmentCode: "RD",
        officeId: "MUM_KW",
        jurisdictionType: "URBAN",
        districtCode: "MUM",
      },
    };
  }
  if (lower.includes("manoj") || lower.includes("water")) {
    return {
      accessToken: "demo_jwt_je_manoj",
      expiresIn: 86400,
      officer: {
        officerId: "off_manoj_kamble_je",
        name: "JE Manoj Kamble",
        designation: "Junior Engineer (Water Supply — Ward L)",
        role: "FIELD_JE",
        departmentCode: "WS",
        officeId: "MUM_L",
        jurisdictionType: "URBAN",
        districtCode: "MUM",
      },
    };
  }
  return {
    accessToken: "demo_jwt_dept_sunil",
    expiresIn: 86400,
    officer: {
      officerId: "off_sunil_desai_ce",
      name: "Sunil Desai",
      designation: "Chief Engineer (Roads & Bridges)",
      role: "DEPT_HEAD",
      departmentCode: "RD",
      officeId: "ALL_OFFICES",
      jurisdictionType: "URBAN",
      districtCode: "MUM",
    },
  };
}

export async function demoMediaPresign(params: {
  mediaType: MediaType;
  fileSizeBytes: number;
  durationSeconds: number;
  captureMode: string;
}): Promise<PresignUploadResponse> {
  if (params.captureMode !== "ENVIRONMENT_CAMERA") {
    throw makeCorrError(
      400,
      "MEDIA_GALLERY_UPLOAD_BLOCKED",
      "Gallery uploads are disabled. Please capture live photo/video using your camera."
    );
  }
  if (params.mediaType === "VIDEO" && params.durationSeconds > 15) {
    throw makeCorrError(400, "VIDEO_DURATION_EXCEEDED", "Video clips must not exceed 15 seconds.");
  }
  const trackingId = `med_trk_${Math.random().toString(16).slice(2, 8)}`;
  return {
    trackingId,
    uploadMethod: "PUT",
    presignedUrl: `https://jansetu-media-raw.s3.ap-south-1.amazonaws.com/raw/${trackingId}`,
    expiresInSeconds: 180,
    s3ObjectKey: `raw/${params.mediaType}/${trackingId}`,
  };
}

export async function demoMediaStatus(
  trackingId: string,
  mediaType: MediaType,
  previewUrl: string
): Promise<MediaStatusResponse> {
  mediaPreviewCache.set(trackingId, { url: previewUrl, type: mediaType });
  return {
    trackingId,
    status: "READY",
    mediaType,
    processedUrl: previewUrl,
    thumbnailUrl: previewUrl,
    keyframeKeys: [`keyframes/${trackingId}/kf_1.jpg`, `keyframes/${trackingId}/kf_2.jpg`],
  };
}

export async function demoResolveJurisdiction(
  latitude: number,
  longitude: number,
  departmentCode: DepartmentCode = "RD"
): Promise<GisJurisdictionResponse> {
  const isSatara = latitude < 18.6 && longitude > 73.7;
  const isHighway =
    departmentCode === "RD" &&
    Math.abs(longitude - 72.855) < 0.004 &&
    latitude > 19.08 &&
    latitude < 19.16;

  if (isSatara) {
    return {
      territoryMatched: true,
      resolutionSource: "GIS_EXACT",
      hierarchyType: "RURAL",
      stateCode: "MH",
      district: { code: "SAT", name: "Satara District" },
      responsibleOffice: {
        officeId: "SAT_PH",
        officeCode: "PH",
        name: "Phaltan Block / Barad Gram Panchayat",
        headDesignation: "Block Development Officer",
        headOfficerId: "off_phaltan_bdo",
      },
      department: {
        code: departmentCode,
        name: CIVIC_CATEGORIES[departmentCode].fullName,
        headOfficerId: "off_satara_zp_ee",
      },
      roadAsset: {
        ownerType: "PMGSY",
        roadName: "Barad Village Link Road",
        dlpActive: false,
      },
      political: {
        assemblyConstituency: "Phaltan (MLA)",
        parliamentaryConstituency: "Madha (MP)",
      },
    };
  }

  const outsidePilot = latitude > 19.35 || latitude < 18.85 || longitude < 72.75 || longitude > 73.05;
  return {
    territoryMatched: !outsidePilot,
    resolutionSource: outsidePilot ? "AI_GEO_FALLBACK" : "GIS_EXACT",
    hierarchyType: "URBAN",
    stateCode: "MH",
    district: { code: "MUM", name: outsidePilot ? "Inferred Municipal District" : "Mumbai Suburban" },
    responsibleOffice: {
      officeId: isHighway ? "MUM_NH48" : "MUM_KW",
      officeCode: isHighway ? "NH48" : "KW",
      name: outsidePilot
        ? "Inferred Local Sub-Division Office"
        : isHighway
        ? "NHAI Project Implementation Unit (WEH)"
        : "Ward K-West Municipal Office",
      headDesignation: isHighway ? "Project Director" : "Assistant Municipal Commissioner",
      headOfficerId: "off_sneha_kulkarni_amc",
    },
    department: {
      code: departmentCode,
      name: CIVIC_CATEGORIES[departmentCode].fullName,
      headOfficerId: "off_sunil_desai_ce",
    },
    roadAsset: {
      ownerType: isHighway ? "NHAI" : "MUNICIPAL",
      roadName: isHighway ? "Western Express Highway (NH-48)" : "Mahatma Gandhi Road",
      dlpActive: false,
    },
    political: {
      assemblyConstituency: "Andheri West (MLA)",
      parliamentaryConstituency: "Mumbai North West (MP)",
    },
  };
}

export async function demoPreviewRouting(params: {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  reportedAddress: string;
  description?: string;
  overrideDept?: DepartmentCode;
}): Promise<RoutingPreviewResponse> {
  const text = (params.description || "").toLowerCase();
  let dept: DepartmentCode = params.overrideDept || "RD";
  if (!params.overrideDept) {
    if (text.includes("water") || text.includes("pipe")) dept = "WS";
    else if (text.includes("drain") || text.includes("manhole") || text.includes("sew")) dept = "DS";
    else if (text.includes("light") || text.includes("wire") || text.includes("power")) dept = "EL";
    else if (text.includes("garbage") || text.includes("trash") || text.includes("waste")) dept = "SW";
    else if (text.includes("encroach") || text.includes("footpath")) dept = "EN";
  }

  const gis = await demoResolveJurisdiction(params.latitude, params.longitude, dept);
  const matchingNearby = issuesState
    .filter((i) => i.status !== "CLOSED" && i.status !== "DISCARDED" && i.departmentCode === dept)
    .map((i) => ({
      issue: i,
      dist: haversineMeters(params.latitude, params.longitude, i.latitude, i.longitude),
    }))
    .filter((x) => x.dist <= 30)
    .sort((a, b) => a.dist - b.dist)[0];

  const catMeta = CIVIC_CATEGORIES[dept];
  const hourNow = new Date().getHours();
  const offHoursPaused = hourNow >= 22 || hourNow < 8;

  return {
    departmentCode: dept,
    departmentName: catMeta.fullName,
    subcategory:
      dept === "RD"
        ? "Deep Pothole (>15cm)"
        : dept === "WS"
        ? "Pipeline Leakage"
        : dept === "DS"
        ? "Blocked Storm Drain"
        : dept === "EL"
        ? "Non-Functional Streetlight"
        : dept === "SW"
        ? "Overflowing Waste Bin"
        : "Public Footpath Encroachment",
    severity: dept === "DS" || dept === "EL" ? "CRITICAL" : "HIGH",
    officeName: gis.responsibleOffice.name,
    officeId: gis.responsibleOffice.officeId,
    hierarchyType: gis.hierarchyType,
    resolutionSource: gis.resolutionSource,
    aiRoutingReasoning:
      gis.resolutionSource === "AI_GEO_FALLBACK"
        ? `Coordinate outside pilot polygons; inferred local ${catMeta.shortName} division from address.`
        : `Visual defect & GIS match ${gis.responsibleOffice.name} (${gis.roadAsset?.ownerType ?? "MUNICIPAL"} asset).`,
    aiEstimatedHours: catMeta.defaultHours,
    offHoursPaused,
    confidence: 0.94,
    duplicateCandidate: matchingNearby
      ? {
          semanticIssueId: matchingNearby.issue.semanticIssueId,
          category: matchingNearby.issue.category,
          departmentCode: matchingNearby.issue.departmentCode,
          status: matchingNearby.issue.status,
          reportedAddress: matchingNearby.issue.reportedAddress,
          distanceMeters: Math.round(matchingNearby.dist * 10) / 10,
          supportCount: matchingNearby.issue.supportCount,
          thumbnailUrl: matchingNearby.issue.beforeMedia.thumbnail,
          createdAt: matchingNearby.issue.createdAt,
        }
      : null,
  };
}

export async function demoCreateIssue(params: {
  mediaTrackingId: string;
  latitude: number;
  longitude: number;
  gpsAccuracyMeters: number;
  reportedAddress: string;
  citizenCategoryOverride?: DepartmentCode | null;
  forceNewIssue?: boolean;
  description?: string;
}): Promise<IssueDetail> {
  const preview = await demoPreviewRouting({
    mediaTrackingId: params.mediaTrackingId,
    latitude: params.latitude,
    longitude: params.longitude,
    reportedAddress: params.reportedAddress,
    description: params.description,
    overrideDept: params.citizenCategoryOverride || undefined,
  });

  if (preview.duplicateCandidate && !params.forceNewIssue) {
    throw makeCorrError(
      409,
      "DUPLICATE_ISSUE_FOUND",
      `Similar ${preview.departmentName} issue exists ${preview.duplicateCandidate.distanceMeters}m away.`,
      undefined,
      { duplicateCandidate: preview.duplicateCandidate }
    );
  }

  const distPrefix = preview.hierarchyType === "RURAL" ? "SAT" : "MUM";
  const offCode = preview.officeId?.split("_")[1] || "KW";
  const seq = String(43 + issuesState.length).padStart(4, "0");
  const semanticIssueId = `${distPrefix}-${offCode}-${preview.departmentCode}-2026-${seq}`;
  const cachedMedia = mediaPreviewCache.get(params.mediaTrackingId);
  const mediaUrl = cachedMedia?.url || PHOTO_POTHOLE_BEFORE;
  const mediaType = cachedMedia?.type || "IMAGE";

  const created: IssueDetail = {
    semanticIssueId,
    status: "REPORTED",
    category: preview.departmentName,
    departmentCode: preview.departmentCode,
    subcategory: preview.subcategory,
    severity: preview.severity,
    description: params.description?.trim() || `${preview.subcategory} captured live on site.`,
    reportedAddress: params.reportedAddress,
    latitude: params.latitude,
    longitude: params.longitude,
    hierarchyType: preview.hierarchyType,
    districtName: preview.hierarchyType === "RURAL" ? "Satara Zilla Parishad" : "Mumbai Suburban (BMC)",
    responsibleOffice: preview.officeName,
    officeId: preview.officeId || "MUM_KW",
    resolutionSource: preview.resolutionSource,
    aiConfidenceScore: preview.confidence,
    aiEstimatedHours: preview.aiEstimatedHours,
    aiResolutionDeadline: hrs(preview.aiEstimatedHours),
    offHoursPaused: preview.offHoursPaused,
    supportCount: 1,
    evidenceCount: 1,
    mergedDuplicatesCount: 0,
    hasCurrentUserSupported: true,
    createdAt: new Date().toISOString(),
    viewedAt: null,
    beforeMedia: {
      type: mediaType,
      url: mediaUrl,
      thumbnail: mediaUrl,
    },
    afterMedia: null,
    evidenceClips: [],
    timeline: [
      {
        status: "REPORTED",
        actor: "Verified Citizen (Live Hardware Camera)",
        timestamp: new Date().toISOString(),
      },
    ],
    notificationsDispatchedTo: [
      `Department Head (${preview.departmentName})`,
      `Office Head (${preview.officeName})`,
    ],
  };

  issuesState = [created, ...issuesState];
  return created;
}

export async function demoGetMapPins(categoryFilter?: string): Promise<GeoJsonPinCollection> {
  const active = issuesState.filter((item) => {
    if (item.status === "CLOSED" || item.status === "DISCARDED") return false;
    if (categoryFilter && categoryFilter !== "ALL" && item.departmentCode !== categoryFilter) {
      return false;
    }
    return true;
  });

  return {
    type: "FeatureCollection",
    features: active.map((i) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [i.longitude, i.latitude],
      },
      properties: {
        semanticIssueId: i.semanticIssueId,
        status: i.status,
        departmentCode: i.departmentCode,
        category: i.category,
        subcategory: i.subcategory,
        severity: i.severity,
        reportedAddress: i.reportedAddress,
        responsibleOffice: i.responsibleOffice,
        hierarchyType: i.hierarchyType,
        supportCount: i.supportCount,
        evidenceCount: i.evidenceCount,
        aiEstimatedHours: i.aiEstimatedHours,
        aiResolutionDeadline: i.aiResolutionDeadline,
        createdAt: i.createdAt,
        thumbnailUrl: i.beforeMedia.thumbnail,
        redFlagBadge: i.status === "RED_FLAGGED",
        flashingRed: i.status === "REOPENED",
        socialMediaPostUrl: i.socialMediaPostUrl,
      },
    })),
  };
}

export async function demoGetIssueById(semanticIssueId: string): Promise<IssueDetail> {
  const found = issuesState.find((i) => i.semanticIssueId === semanticIssueId);
  if (!found) {
    throw makeCorrError(404, "ISSUE_NOT_FOUND", `The issue ID ${semanticIssueId} does not exist.`);
  }
  return structuredClone(found);
}

export async function demoSupportIssue(semanticIssueId: string) {
  const user = getDemoUserFromStorage();
  if (!user) {
    throw makeCorrError(401, "AUTH_REQUIRED", "Please log in to support an issue.");
  }
  const found = issuesState.find((i) => i.semanticIssueId === semanticIssueId);
  if (!found) {
    throw makeCorrError(404, "ISSUE_NOT_FOUND", "Issue not found.");
  }
  if (found.hasCurrentUserSupported) {
    throw makeCorrError(
      409,
      "DUPLICATE_SUPPORT_BLOCKED",
      "You are already supporting this issue."
    );
  }
  found.supportCount += 1;
  found.hasCurrentUserSupported = true;
  if (found.supportCount >= 50) {
    found.severity = "CRITICAL";
  }
  return {
    semanticIssueId: found.semanticIssueId,
    updatedSupportCount: found.supportCount,
    isPriorityBumped: found.supportCount >= 50,
  };
}

export async function demoAddEvidence(
  semanticIssueId: string,
  mediaTrackingId: string,
  caption: string
) {
  const found = issuesState.find((i) => i.semanticIssueId === semanticIssueId);
  if (!found) {
    throw makeCorrError(404, "ISSUE_NOT_FOUND", "Issue not found.");
  }
  const cached = mediaPreviewCache.get(mediaTrackingId);
  const clipUrl = cached?.url || PHOTO_POTHOLE_BEFORE;
  found.evidenceCount += 1;
  found.mergedDuplicatesCount += 1;
  found.evidenceClips.push({
    id: `ev_${Date.now()}`,
    mediaType: cached?.type || "IMAGE",
    url: clipUrl,
    thumbnailUrl: clipUrl,
    caption: caption || "Corroborating live camera evidence",
    timestamp: new Date().toISOString(),
  });
  return {
    semanticIssueId: found.semanticIssueId,
    evidenceCount: found.evidenceCount,
    supportCount: found.supportCount,
  };
}

export async function demoGetBallot(semanticIssueId: string): Promise<BallotDetails> {
  const issue = await demoGetIssueById(semanticIssueId);
  const tally = issue.voting ?? {
    votingDeadline: hrs(38),
    totalVotesCast: 10,
    votesYes: 8,
    votesNo: 2,
    currentApprovalRate: 80.0,
  };
  const prevVote = citizenVotesMap.get(semanticIssueId);
  return {
    semanticIssueId: issue.semanticIssueId,
    location: issue.reportedAddress,
    category: issue.category,
    departmentName: issue.category,
    responsibleOffice: issue.responsibleOffice,
    votingActive: issue.status === "PENDING_CITIZEN_VOTE",
    remainingSeconds: 137520,
    beforeVisual: {
      mediaType: issue.beforeMedia.type,
      url: issue.beforeMedia.url,
      thumbnail: issue.beforeMedia.thumbnail,
    },
    afterVisual: {
      mediaType: issue.afterMedia?.type || "IMAGE",
      url: issue.afterMedia?.url || PHOTO_POTHOLE_AFTER,
      thumbnail: issue.afterMedia?.thumbnail || PHOTO_POTHOLE_AFTER,
      submittedBy: issue.afterMedia?.submittedBy || "JE Santosh Jadhav",
      geofenceDistanceMeters: issue.afterMedia?.geofenceDistanceMeters ?? 1.2,
      resolutionNotes:
        issue.afterMedia?.resolutionNotes ||
        "Cold-mix asphalt patch compacted and leveled.",
    },
    tally: {
      yesVotes: tally.votesYes,
      noVotes: tally.votesNo,
      totalVotes: tally.totalVotesCast,
      approvalRate: tally.currentApprovalRate,
    },
    hasCurrentUserVoted: Boolean(prevVote),
    userVoteChoice: prevVote,
    receiptHash: prevVote ? `vrc_${semanticIssueId.toLowerCase()}` : undefined,
  };
}

export async function demoCastVote(
  semanticIssueId: string,
  vote: "YES_FIXED" | "STILL_BROKEN"
): Promise<VoteCastResponse> {
  const user = getDemoUserFromStorage();
  if (!user || user.role !== "CITIZEN") {
    throw makeCorrError(
      403,
      "CITIZEN_ROLE_REQUIRED",
      "Only verified citizens (+91 OTP) may vote on repair completion."
    );
  }
  if (citizenVotesMap.has(semanticIssueId)) {
    throw makeCorrError(
      409,
      "DUPLICATE_VOTE_BLOCKED",
      "You have already cast your verification vote on this issue."
    );
  }
  const found = issuesState.find((i) => i.semanticIssueId === semanticIssueId);
  if (!found) {
    throw makeCorrError(404, "ISSUE_NOT_FOUND", "Issue not found.");
  }
  if (!found.voting) {
    found.voting = {
      votingDeadline: hrs(48),
      totalVotesCast: 0,
      votesYes: 0,
      votesNo: 0,
      currentApprovalRate: 0,
    };
  }
  if (vote === "YES_FIXED") found.voting.votesYes += 1;
  else found.voting.votesNo += 1;
  found.voting.totalVotesCast = found.voting.votesYes + found.voting.votesNo;
  found.voting.currentApprovalRate =
    Math.round((found.voting.votesYes / Math.max(1, found.voting.totalVotesCast)) * 1000) / 10;
  citizenVotesMap.set(semanticIssueId, vote);

  return {
    semanticIssueId,
    receiptHash: `vrc_${Math.random().toString(16).slice(2, 12)}`,
    currentTally: {
      yesVotes: found.voting.votesYes,
      noVotes: found.voting.votesNo,
      approvalRate: found.voting.currentApprovalRate,
    },
  };
}

export async function demoGetWorkforceInbox(requestedDept?: DepartmentCode): Promise<{
  items: WorkOrderItem[];
  analytics: DeptAnalyticsData;
}> {
  const user = getDemoUserFromStorage();
  if (!user || user.role === "CITIZEN") {
    throw makeCorrError(403, "CROSS_DEPARTMENT_FORBIDDEN", "Officer credentials required.");
  }
  if (
    requestedDept &&
    user.role === "DEPT_HEAD" &&
    user.departmentCode &&
    requestedDept !== user.departmentCode
  ) {
    throw makeCorrError(
      403,
      "CROSS_DEPARTMENT_FORBIDDEN",
      `Restricted to ${CIVIC_CATEGORIES[user.departmentCode].fullName}. Cross-department data cannot be accessed.`
    );
  }

  const filtered = issuesState
    .filter((i) => i.status !== "CLOSED" && i.status !== "DISCARDED")
    .filter((i) => {
      if (user.role === "DEPT_HEAD") return i.departmentCode === user.departmentCode;
      if (user.role === "OFFICE_HEAD") return i.officeId === user.officeId;
      if (user.role === "FIELD_JE") return i.departmentCode === user.departmentCode;
      return true;
    });

  const items: WorkOrderItem[] = filtered.map((i) => ({
    semanticIssueId: i.semanticIssueId,
    status: i.status,
    departmentCode: i.departmentCode,
    category: i.category,
    subcategory: i.subcategory,
    severity: i.severity,
    reportedAddress: i.reportedAddress,
    latitude: i.latitude,
    longitude: i.longitude,
    officeId: i.officeId,
    officeName: i.responsibleOffice,
    hierarchyType: i.hierarchyType,
    supportCount: i.supportCount,
    evidenceCount: i.evidenceCount,
    aiEstimatedHours: i.aiEstimatedHours,
    aiResolutionDeadline: i.aiResolutionDeadline,
    createdAt: i.createdAt,
    viewedAt: i.viewedAt ?? null,
    delegatedToName: i.delegatedToName ?? null,
    beforeMedia: i.beforeMedia,
    rejectionRatePercent: i.status === "REOPENED" ? 75 : undefined,
    socialMediaPostUrl: i.socialMediaPostUrl,
    dlpFlagged: i.dlpFlagged,
  }));

  const analytics: DeptAnalyticsData = {
    activeTickets: Math.max(items.length, 84),
    resolvedThisWeek: 142,
    aiSlaCompliancePercent: 88.4,
    avgFixHours: 31.5,
    avgAiEstimatedHours: 38.0,
    breachRiskCount: 6,
    unviewedWarningCount: items.filter((t) => !t.viewedAt).length,
    weeklyTrend: [
      { day: "Mon", resolved: 18, breached: 2 },
      { day: "Tue", resolved: 24, breached: 1 },
      { day: "Wed", resolved: 21, breached: 3 },
      { day: "Thu", resolved: 27, breached: 1 },
      { day: "Fri", resolved: 29, breached: 2 },
      { day: "Sat", resolved: 15, breached: 0 },
      { day: "Sun", resolved: 8, breached: 1 },
    ],
    jeLeaderboard: [
      { officerId: "off_santosh_jadhav_je", name: "JE Santosh Jadhav", wardOrBlock: "Ward K-West", slaPercent: 92, avgHours: 22.4, resolvedCount: 41 },
      { officerId: "off_rohan_kulkarni_je", name: "JE Rohan Kulkarni", wardOrBlock: "Ward K-West", slaPercent: 86, avgHours: 29.1, resolvedCount: 34 },
      { officerId: "off_vikram_sawant_je", name: "JE Vikram Sawant", wardOrBlock: "NH-48 PIU", slaPercent: 79, avgHours: 35.8, resolvedCount: 28 },
      { officerId: "off_manoj_kamble_je", name: "JE Manoj Kamble", wardOrBlock: "Ward L Kurla", slaPercent: 64, avgHours: 43.2, resolvedCount: 19 },
    ],
    hotspots: [
      { corridor: "Western Express Hwy (NH-48)", officeCode: "MUM_NH48", count: 18, severity: "HIGH" },
      { corridor: "SV Road & Andheri Station W", officeCode: "MUM_KW", count: 14, severity: "CRITICAL" },
      { corridor: "New Link Road Corridor", officeCode: "MUM_KW", count: 9, severity: "MEDIUM" },
    ],
  };

  return { items, analytics };
}

export async function demoMarkViewed(semanticIssueId: string): Promise<string> {
  const found = issuesState.find((i) => i.semanticIssueId === semanticIssueId);
  if (found && !found.viewedAt) {
    found.viewedAt = new Date().toISOString();
    found.timeline.push({
      status: "VIEWED_BY_HEAD",
      actor: getDemoUserFromStorage()?.name || "Department Official",
      timestamp: found.viewedAt,
    });
  }
  return found?.viewedAt || new Date().toISOString();
}

export async function demoGetTeamOfficers(): Promise<TeamOfficer[]> {
  const user = getDemoUserFromStorage();
  if (!user) return [];
  return INITIAL_OFFICERS.filter((o) => {
    if (user.role === "DEPT_HEAD") return o.departmentCode === user.departmentCode;
    if (user.role === "OFFICE_HEAD") return o.officeId === user.officeId;
    return true;
  });
}

export async function demoDelegateIssue(params: {
  semanticIssueId: string;
  assigneeOfficerId: string;
  internalDirective: string;
}) {
  const found = issuesState.find((i) => i.semanticIssueId === params.semanticIssueId);
  const officer = INITIAL_OFFICERS.find((o) => o.officerId === params.assigneeOfficerId);
  if (!found || !officer) {
    throw makeCorrError(404, "ISSUE_NOT_FOUND", "Issue or officer not found.");
  }
  found.status = "WORK_ASSIGNED";
  found.viewedAt = found.viewedAt || new Date().toISOString();
  found.delegatedToName = officer.name;
  found.timeline.push({
    status: "WORK_ASSIGNED",
    actor: `Delegated to ${officer.name}`,
    note: params.internalDirective,
    timestamp: new Date().toISOString(),
  });
  return {
    semanticIssueId: found.semanticIssueId,
    status: found.status,
    assignedTo: officer.name,
    delegatedAt: new Date().toISOString(),
  };
}

export async function demoResolveIssue(params: {
  semanticIssueId: string;
  mediaTrackingId: string;
  officerLatitude: number;
  officerLongitude: number;
  resolutionNotes: string;
}) {
  const found = issuesState.find((i) => i.semanticIssueId === params.semanticIssueId);
  if (!found) throw makeCorrError(404, "ISSUE_NOT_FOUND", "Issue not found.");
  const user = getDemoUserFromStorage();
  if (!user || user.role === "CITIZEN") {
    throw makeCorrError(403, "CROSS_DEPARTMENT_FORBIDDEN", "Authorized department personnel only.");
  }
  if (user.departmentCode && user.departmentCode !== found.departmentCode && user.role !== "OFFICE_HEAD") {
    throw makeCorrError(
      403,
      "CROSS_DEPARTMENT_FORBIDDEN",
      "You are only authorized to resolve your department's issues."
    );
  }
  const dist = haversineMeters(
    found.latitude,
    found.longitude,
    params.officerLatitude,
    params.officerLongitude
  );
  if (dist > 30) {
    throw makeCorrError(
      403,
      "GEOFENCE_DISTANCE_EXCEEDED",
      `Geofence validation failed. You are ${Math.round(dist)}m away (maximum 30m allowed).`
    );
  }
  const cached = mediaPreviewCache.get(params.mediaTrackingId);
  const afterUrl = cached?.url || PHOTO_POTHOLE_AFTER;
  found.status = "PENDING_CITIZEN_VOTE";
  found.afterMedia = {
    type: cached?.type || "IMAGE",
    url: afterUrl,
    thumbnail: afterUrl,
    submittedBy: user.name || "Field JE",
    submittedAt: new Date().toISOString(),
    geofenceDistanceMeters: Math.round(dist * 10) / 10,
    resolutionNotes: params.resolutionNotes,
  };
  found.voting = {
    votingDeadline: hrs(48),
    totalVotesCast: 0,
    votesYes: 0,
    votesNo: 0,
    currentApprovalRate: 0,
  };
  found.timeline.push({
    status: "PENDING_CITIZEN_VOTE",
    actor: `${user.name || "Field Officer"} (${Math.round(dist * 10) / 10}m Geofence)`,
    note: params.resolutionNotes,
    timestamp: new Date().toISOString(),
  });
  return {
    semanticIssueId: found.semanticIssueId,
    status: found.status,
    geofenceDistanceMeters: Math.round(dist * 10) / 10,
    votingWindowExpiresAt: found.voting.votingDeadline,
    supportersNotified: found.supportCount,
  };
}

export async function demoRaiseRedFlag(params: {
  semanticIssueId: string;
  reasonCode: string;
  explanation: string;
  onSiteProofMediaTrackingId: string;
  officerLatitude: number;
  officerLongitude: number;
}) {
  const found = issuesState.find((i) => i.semanticIssueId === params.semanticIssueId);
  if (!found) throw makeCorrError(404, "ISSUE_NOT_FOUND", "Issue not found.");
  if (found.status === "RED_FLAGGED") {
    throw makeCorrError(
      409,
      "RED_FLAG_ALREADY_ACTIVE",
      "A red flag is already under review for this issue."
    );
  }
  const user = getDemoUserFromStorage();
  if (!user || user.role === "CITIZEN") {
    throw makeCorrError(403, "CROSS_DEPARTMENT_FORBIDDEN", "Only assigned department officers can flag issues.");
  }
  if (user.departmentCode && user.departmentCode !== found.departmentCode && user.role !== "OFFICE_HEAD") {
    throw makeCorrError(
      403,
      "CROSS_DEPARTMENT_FORBIDDEN",
      "Cross-department red flagging is strictly blocked."
    );
  }
  const dist = haversineMeters(
    found.latitude,
    found.longitude,
    params.officerLatitude,
    params.officerLongitude
  );
  if (dist > 50) {
    throw makeCorrError(
      403,
      "GEOFENCE_DISTANCE_EXCEEDED",
      `On-site proof must be captured within 50m (current: ${Math.round(dist)}m).`
    );
  }
  const cached = mediaPreviewCache.get(params.onSiteProofMediaTrackingId);
  found.status = "RED_FLAGGED";
  found.redFlag = {
    reasonCode: params.reasonCode,
    explanation: params.explanation,
    flaggedByOfficerName: user.name || "Department Officer",
    flaggedAt: new Date().toISOString(),
    onSiteProofUrl: cached?.url || PHOTO_WATER_SITE,
    officerLatitude: params.officerLatitude,
    officerLongitude: params.officerLongitude,
    geofenceDistanceMeters: Math.round(dist * 10) / 10,
  };
  found.timeline.push({
    status: "RED_FLAGGED",
    actor: `${user.name || "Officer"} (${params.reasonCode})`,
    note: params.explanation,
    timestamp: new Date().toISOString(),
  });
  return {
    semanticIssueId: found.semanticIssueId,
    status: found.status,
    publicBadge: "Marked as Suspected Fake by Department — Under Admin Review",
  };
}

export async function demoGetFraudQueue(): Promise<{
  queue: FraudQueueItem[];
  killSwitch: KillSwitchState;
  directory: JurisdictionDirectoryRow[];
  slaBenchmarks: SlaBenchmarkConfig[];
}> {
  const queue: FraudQueueItem[] = issuesState
    .filter((i) => i.status === "RED_FLAGGED" && i.redFlag)
    .map((i) => ({
      semanticIssueId: i.semanticIssueId,
      departmentCode: i.departmentCode,
      category: i.category,
      reportedAddress: i.reportedAddress,
      latitude: i.latitude,
      longitude: i.longitude,
      reporterCredibilityScore: 100,
      reporterMaskedId: "usr_c78e••42b1",
      evidenceCount: i.evidenceCount,
      citizenMedia: i.beforeMedia,
      officerName: i.redFlag!.flaggedByOfficerName,
      officerDesignation: `Officer (${i.departmentCode})`,
      reasonCode: i.redFlag!.reasonCode,
      explanation: i.redFlag!.explanation,
      onSiteProofUrl: i.redFlag!.onSiteProofUrl,
      officerLatitude: i.redFlag!.officerLatitude,
      officerLongitude: i.redFlag!.officerLongitude,
      geofenceDistanceMeters: i.redFlag!.geofenceDistanceMeters,
      flaggedAt: i.redFlag!.flaggedAt,
    }));

  return {
    queue,
    killSwitch: structuredClone(killSwitchState),
    directory: structuredClone(directoryRows),
    slaBenchmarks: structuredClone(slaBenchmarks),
  };
}

export async function demoDiscardFraudIssue(
  semanticIssueId: string,
  auditNotes: string,
  penalizeReporter: boolean
) {
  const found = issuesState.find((i) => i.semanticIssueId === semanticIssueId);
  if (!found) throw makeCorrError(404, "ISSUE_NOT_FOUND", "Issue not found.");
  found.status = "DISCARDED";
  found.timeline.push({
    status: "DISCARDED",
    actor: `Admin Ankita Mehta (${penalizeReporter ? "-25 Credibility" : "No penalty"})`,
    note: auditNotes,
    timestamp: new Date().toISOString(),
  });
  return {
    semanticIssueId,
    status: "DISCARDED",
    purgedFromActiveMap: true,
  };
}

export async function demoDismissRedFlag(semanticIssueId: string, auditNotes: string) {
  const found = issuesState.find((i) => i.semanticIssueId === semanticIssueId);
  if (!found) throw makeCorrError(404, "ISSUE_NOT_FOUND", "Issue not found.");
  found.status = "WORK_IN_PROGRESS";
  found.redFlag = null;
  found.timeline.push({
    status: "FLAG_DISMISSED",
    actor: "Admin Ankita Mehta (Officer Warning Logged)",
    note: auditNotes || "Defect confirmed real; reverted to active repair.",
    timestamp: new Date().toISOString(),
  });
  return { semanticIssueId, status: "WORK_IN_PROGRESS" };
}

export async function demoToggleKillSwitch(action: "PAUSE" | "RESUME", reason: string) {
  killSwitchState = {
    ...killSwitchState,
    paused: action === "PAUSE",
    reason: reason || (action === "PAUSE" ? "Emergency Disaster Relief Mode" : "Normal SLA Mode"),
    updatedAt: new Date().toISOString(),
    updatedBy: getDemoUserFromStorage()?.name || "Ankita Mehta (ADMIN)",
  };
  return structuredClone(killSwitchState);
}

export async function demoSaveSlaBenchmarks(next: SlaBenchmarkConfig[]) {
  slaBenchmarks = structuredClone(next);
  return slaBenchmarks;
}

export async function demoGetScoreboard(districtCode = "MUM"): Promise<ScoreboardData> {
  const isSatara = districtCode === "SAT";
  return {
    districtCode,
    districtName: isSatara ? "Satara Rural (Zilla Parishad)" : "Mumbai Urban (BMC)",
    lastUpdatedAt: new Date().toISOString(),
    kpis: isSatara
      ? {
          activeUnresolved: 18,
          citizenVerifiedClosed: 114,
          aiSlaCompliancePercent: 79.6,
          activeTier4Escalations: 2,
        }
      : {
          activeUnresolved: issuesState.filter((i) => i.status !== "CLOSED" && i.status !== "DISCARDED").length + 65,
          citizenVerifiedClosed: 418,
          aiSlaCompliancePercent: 82.4,
          activeTier4Escalations: 7,
        },
    departmentTable: isSatara
      ? [
          { departmentCode: "SW", departmentName: "Solid Waste / Sanitation", activeCount: 3, slaCompliancePercent: 91.0, citizenApprovalPercent: 94.2, avgResolutionHours: 14.5, overdueOrTweetedCount: 0 },
          { departmentCode: "WS", departmentName: "Rural Water Supply", activeCount: 5, slaCompliancePercent: 84.5, citizenApprovalPercent: 88.0, avgResolutionHours: 26.2, overdueOrTweetedCount: 1 },
          { departmentCode: "RD", departmentName: "ZP / PMGSY Roads", activeCount: 7, slaCompliancePercent: 74.2, citizenApprovalPercent: 81.5, avgResolutionHours: 138.0, overdueOrTweetedCount: 1 },
          { departmentCode: "EL", departmentName: "MSEDCL Rural Power", activeCount: 3, slaCompliancePercent: 78.8, citizenApprovalPercent: 83.4, avgResolutionHours: 31.4, overdueOrTweetedCount: 0 },
        ]
      : [
          { departmentCode: "SW", departmentName: "Solid Waste Management", activeCount: 11, slaCompliancePercent: 93.2, citizenApprovalPercent: 95.1, avgResolutionHours: 9.8, overdueOrTweetedCount: 0 },
          { departmentCode: "RD", departmentName: "Roads & Bridges Dept", activeCount: 24, slaCompliancePercent: 86.5, citizenApprovalPercent: 88.4, avgResolutionHours: 34.2, overdueOrTweetedCount: 2 },
          { departmentCode: "EL", departmentName: "Street Lighting & Power", activeCount: 12, slaCompliancePercent: 81.9, citizenApprovalPercent: 86.0, avgResolutionHours: 27.5, overdueOrTweetedCount: 1 },
          { departmentCode: "WS", departmentName: "Water Supply & Hydraulics", activeCount: 14, slaCompliancePercent: 78.0, citizenApprovalPercent: 82.1, avgResolutionHours: 21.4, overdueOrTweetedCount: 2 },
          { departmentCode: "DS", departmentName: "Drainage & Sewerage", activeCount: 11, slaCompliancePercent: 64.1, citizenApprovalPercent: 71.5, avgResolutionHours: 23.9, overdueOrTweetedCount: 2 },
          { departmentCode: "EN", departmentName: "Anti-Encroachment", activeCount: 5, slaCompliancePercent: 76.0, citizenApprovalPercent: 84.0, avgResolutionHours: 162.0, overdueOrTweetedCount: 0 },
        ],
    heatmapPoints: isSatara
      ? [
          { lat: 17.9912, lng: 74.4321, intensity: 0.9, label: "Barad GP Culvert Cluster" },
          { lat: 17.9825, lng: 74.4212, intensity: 0.7, label: "Phaltan ST Stand Road" },
          { lat: 18.001, lng: 74.448, intensity: 0.5, label: "Sakharwadi Approach" },
        ]
      : [
          { lat: 19.1198, lng: 72.8465, intensity: 0.95, label: "MG Road / Andheri West" },
          { lat: 19.1152, lng: 72.8551, intensity: 0.85, label: "WEH Gundavali" },
          { lat: 19.1362, lng: 72.8304, intensity: 0.72, label: "Link Road" },
          { lat: 19.0865, lng: 72.8891, intensity: 0.65, label: "Kurla LBS Marg" },
          { lat: 19.1181, lng: 72.8453, intensity: 0.9, label: "SV Road Drain" },
        ],
    representatives: isSatara
      ? [
          { id: "rep_phaltan", name: "Phaltan MLA / Barad Gram Sarpanch", roleTitle: "MLA & Gram Panchayat", constituency: "Phaltan Block • Satara ZP", hierarchyType: "RURAL", resolutionRatePercent: 74, slaCompliancePercent: 78, tier4AlertCount: 2, handle: "@MLAPhaltan" },
          { id: "rep_satara_mp", name: "Madha Parliamentary Constituency", roleTitle: "Member of Parliament", constituency: "Phaltan / Barad Cluster", hierarchyType: "RURAL", resolutionRatePercent: 79, slaCompliancePercent: 81, tier4AlertCount: 1, handle: "@SataraZP" },
        ]
      : [
          { id: "rep_kw", name: "Andheri West MLA & Cllr. Rajesh Tiwari", roleTitle: "Ward K-West Corporator & MLA", constituency: "Andheri West (Ward K-West)", hierarchyType: "URBAN", resolutionRatePercent: 87, slaCompliancePercent: 89, tier4AlertCount: 2, handle: "@CorpWardKW" },
          { id: "rep_l", name: "Kurla MLA & Ward L Committee", roleTitle: "Ward L Corporator & MLA", constituency: "Kurla West (Ward L)", hierarchyType: "URBAN", resolutionRatePercent: 71, slaCompliancePercent: 68, tier4AlertCount: 4, handle: "@CorpWardL" },
          { id: "rep_weh", name: "Mumbai North Central Corridor", roleTitle: "MP & NHAI Oversight", constituency: "WEH / NH-48 Stretch", hierarchyType: "URBAN", resolutionRatePercent: 83, slaCompliancePercent: 85, tier4AlertCount: 1, handle: "@NHAI_Official" },
        ],
    recentEscalations: [
      {
        semanticIssueId: "MUM-KW-DS-2026-0012",
        departmentName: "BMC Drainage & Sewerage",
        location: "SV Road Junction, Andheri West",
        hoursPending: 62,
        aiHours: 18,
        tweetUrl: "https://x.com/JanSetuOfficial/status/1892405552101",
        handlesTagged: ["@mybmc", "@IADNMC_Mumbai", "@CorpWardKW", "@CMOMaharashtra"],
        timestamp: hrs(-2),
        text: "🚨 CIVIC ACCOUNTABILITY ALERT: Unresolved Storm Drain Overflow at SV Road Junction! Issue ID: MUM-KW-DS-2026-0012 • Reopened after 75% citizen rejection.",
      },
      {
        semanticIssueId: "MUM-KW-RD-2026-0042",
        departmentName: "BMC Roads & Bridges",
        location: "MG Road near Navrang Cinema",
        hoursPending: 48,
        aiHours: 48,
        tweetUrl: "https://x.com/JanSetuOfficial/status/1892401928371",
        handlesTagged: ["@mybmcroads", "@MLAChandivali", "@CorpWardKW"],
        timestamp: hrs(-10),
        text: "🚨 Update: Repair submitted by @mybmcroads for MUM-KW-RD-2026-0042. Citizen Dual-Approval voting is now live (80.0% approval so far).",
      },
    ],
  };
}
