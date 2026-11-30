import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.LOCAL_API_PORT || 4000);

process.env.AI_GATEWAY_LOCAL_URL ||= "http://127.0.0.1:8000";
process.env.GIS_LOCAL_URL ||= `http://127.0.0.1:${PORT}`;
process.env.ENABLE_DEMO_OTP ||= "true";

const USE_LOCAL_STORE =
  process.env.LOCAL_MOCK_AWS === "true" ||
  (!process.env.AWS_ACCESS_KEY_ID && !process.env.AWS_PROFILE);

async function loadHandler(relPath, exportName = "handler") {
  const fullPath = path.join(ROOT, relPath);
  const mod = await import(pathToFileURL(fullPath).href);
  return mod[exportName];
}

const [
  authHandler,
  authorizerHandler,
  gisHandler,
  issueHandler,
  mediaHandler,
  analyticsHandler,
] = await Promise.all([
  loadHandler("services/iam-service/dist/controller/authController.js", "handler"),
  loadHandler("services/iam-service/dist/controller/authController.js", "authorizerHandler"),
  loadHandler("services/gis-service/dist/controller/gisController.js", "handler"),
  loadHandler("services/issue-core-service/dist/controller/issueController.js", "handler"),
  loadHandler("services/media-service/api-presigner-ts/dist/controller/mediaController.js", "handler"),
  loadHandler("services/analytics-map-service/dist/controller/publicMapController.js", "handler"),
]);

// Local in-memory store used ONLY when AWS credentials are absent
const LOCAL_STORE_PATH = path.join(__dirname, ".local-issues.json");
const LOCAL_USERS_PATH = path.join(__dirname, ".local-users.json");
const LOCAL_MEDIA_DIR = path.join(__dirname, ".local-media");
const localMedia = new Map();

function saveLocalMedia(rec) {
  try {
    fs.mkdirSync(LOCAL_MEDIA_DIR, { recursive: true });
    const safeId = path.basename(String(rec.trackingId || ""));
    if (!safeId) return;
    fs.writeFileSync(path.join(LOCAL_MEDIA_DIR, `${safeId}.bin`), rec.buffer || Buffer.alloc(0));
    fs.writeFileSync(
      path.join(LOCAL_MEDIA_DIR, `${safeId}.json`),
      JSON.stringify({
        trackingId: rec.trackingId,
        mediaType: rec.mediaType,
        mimeType: rec.mimeType,
        status: rec.status,
      })
    );
  } catch {
    // ignore disk write error
  }
}

function getLocalMedia(trackingId) {
  if (localMedia.has(trackingId)) return localMedia.get(trackingId);
  try {
    const safeId = path.basename(String(trackingId || ""));
    const metaPath = path.join(LOCAL_MEDIA_DIR, `${safeId}.json`);
    const binPath = path.join(LOCAL_MEDIA_DIR, `${safeId}.bin`);
    if (fs.existsSync(metaPath) && fs.existsSync(binPath)) {
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      const buffer = fs.readFileSync(binPath);
      const base64 = buffer.toString("base64");
      const rec = {
        ...meta,
        buffer,
        base64,
        dataUrl: `data:${meta.mimeType || "image/jpeg"};base64,${base64}`,
      };
      localMedia.set(trackingId, rec);
      return rec;
    }
  } catch {
    // ignore disk read error
  }
  return null;
}
const localIssues = new Map();
const localUsers = new Map(); // email -> { officerId, name, email, password, designation, role, departmentCode, districtCode, officeId }
const localVotes = new Map(); // semanticIssueId -> Map<userId, "YES_FIXED" | "STILL_BROKEN">
let localKillSwitch = {
  paused: false,
  reason: "Normal auto-escalation active",
  updatedAt: new Date().toISOString(),
  updatedBy: "SYSTEM",
  districtHourlyPostsUsed: 0,
  districtHourlyPostsCap: 20,
};
let localSeq = 1;

function loadLocalIssues() {
  try {
    if (!fs.existsSync(LOCAL_STORE_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, "utf8"));
    if (Array.isArray(raw.issues)) {
      for (const item of raw.issues) {
        if (item?.semanticIssueId) localIssues.set(item.semanticIssueId, item);
      }
    }
    if (typeof raw.seq === "number") localSeq = raw.seq;
  } catch {
    // ignore corrupt local cache
  }
}

function saveLocalIssues() {
  try {
    fs.writeFileSync(
      LOCAL_STORE_PATH,
      JSON.stringify({ seq: localSeq, issues: Array.from(localIssues.values()) }, null, 2)
    );
  } catch {
    // ignore write error
  }
}

function loadLocalUsers() {
  try {
    if (!fs.existsSync(LOCAL_USERS_PATH)) return;
    const raw = JSON.parse(fs.readFileSync(LOCAL_USERS_PATH, "utf8"));
    if (Array.isArray(raw)) {
      for (const u of raw) {
        if (u?.email) localUsers.set(u.email.toLowerCase(), u);
      }
    }
  } catch {
    // ignore corrupt local users
  }
}

function saveLocalUsers() {
  try {
    fs.writeFileSync(LOCAL_USERS_PATH, JSON.stringify(Array.from(localUsers.values()), null, 2));
  } catch {
    // ignore write error
  }
}

loadLocalIssues();
loadLocalUsers();

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function setCorsHeaders(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type,Authorization,X-Correlation-ID");
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

function envelope(data, message, pathName, correlationId, statusCode = 200) {
  return {
    success: statusCode >= 200 && statusCode < 300,
    statusCode,
    message,
    data,
    error: null,
    metadata: {
      timestamp: new Date().toISOString(),
      correlationId: correlationId || `corr-${Date.now()}`,
      path: pathName,
      version: "v1",
    },
  };
}

function getLocalUserId(req) {
  const authHeader = String(req.headers?.authorization || "");
  if (authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    const parts = token.split(".");
    if (parts.length >= 2) {
      try {
        const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));
        if (payload?.sub) return String(payload.sub);
      } catch {
        // ignore invalid token payload in local mode
      }
    }
  }
  return "cit_local_01";
}

function toApiGwEvent(req, url, body, authContext) {
  const queryStringParameters = {};
  for (const [k, v] of url.searchParams.entries()) {
    queryStringParameters[k] = v;
  }
  return {
    version: "2.0",
    routeKey: `${req.method} ${url.pathname}`,
    rawPath: url.pathname,
    rawQueryString: url.search.replace(/^\?/, ""),
    headers: req.headers,
    queryStringParameters,
    requestContext: {
      http: { method: req.method, path: url.pathname },
      ...(authContext ? { authorizer: { lambda: authContext } } : {}),
    },
    body: body || undefined,
    isBase64Encoded: false,
  };
}

function sendLambdaResponse(res, lambdaRes) {
  setCorsHeaders(res);
  const statusCode = lambdaRes?.statusCode || 200;
  const headers = lambdaRes?.headers || {};
  for (const [k, v] of Object.entries(headers)) {
    res.setHeader(k, String(v));
  }
  res.statusCode = statusCode;
  res.end(lambdaRes?.body || "");
}

function sendJson(res, statusCode, payload) {
  setCorsHeaders(res);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(payload));
}

async function callRealGis(latitude, longitude, departmentCode, aiAssetHint, correlationId) {
  const lambdaRes = await gisHandler({
    version: "2.0",
    routeKey: "POST /v1/gis/resolve-jurisdiction",
    rawPath: "/v1/gis/resolve-jurisdiction",
    headers: { "content-type": "application/json", "x-correlation-id": correlationId },
    requestContext: { http: { method: "POST", path: "/v1/gis/resolve-jurisdiction" } },
    body: JSON.stringify({ latitude, longitude, departmentCode, aiAssetHint }),
    isBase64Encoded: false,
  });
  const parsed = JSON.parse(lambdaRes.body || "{}");
  return parsed.data;
}

async function callAiFallbackOffice(payload, ai, dept, correlationId) {
  try {
    const resp = await fetch(`${process.env.AI_GATEWAY_LOCAL_URL}/internal/v1/ai/fallback-office`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Correlation-ID": correlationId },
      body: JSON.stringify({
        latitude: payload.latitude,
        longitude: payload.longitude,
        reverseGeocodedAddress: payload.reportedAddress || "",
        departmentCode: dept,
        departmentName: ai.departmentName,
        infrastructureAssetHint: ai.infrastructureAssetHint,
        predictedOfficeType: ai.predictedOfficeType,
      }),
    });
    const json = await resp.json();
    if (json?.success && json.data) return json.data;
  } catch {
    // fallback silently
  }
  return null;
}

async function callRealAiAnalyze(mediaRec, payload, correlationId) {
  const aiUrl = `${process.env.AI_GATEWAY_LOCAL_URL}/internal/v1/ai/analyze`;
  let resp;
  try {
    resp = await fetch(aiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Correlation-ID": correlationId },
      body: JSON.stringify({
        mediaTrackingId: mediaRec.trackingId,
        mediaType: mediaRec.mediaType,
        s3Bucket: "local-memory",
        keyframeKeys: [mediaRec.trackingId],
        citizenDescription: payload.description || "",
        reverseGeocodedAddress: payload.reportedAddress || "",
        latitude: payload.latitude,
        longitude: payload.longitude,
        inlineImageBase64: mediaRec.base64,
      }),
    });
  } catch (networkErr) {
    console.warn(`[local-api-gateway] AI gateway unreachable at ${aiUrl} (${networkErr?.message || networkErr}); using local heuristic fallback.`);
    const desc = String(payload.description || "").toLowerCase();
    let departmentCode = "RD";
    let departmentName = "Roads & Bridges Department";
    let subcategory = "Pothole / Road Damage";
    let infrastructureAssetHint = "MUNICIPAL_STREET";
    if (desc.includes("water") || desc.includes("pipe") || desc.includes("leak")) {
      departmentCode = "WS";
      departmentName = "Water Supply Department";
      subcategory = "Pipeline Leak";
      infrastructureAssetHint = "MUNICIPAL_WATER_MAIN";
    } else if (desc.includes("drain") || desc.includes("sewer") || desc.includes("manhole")) {
      departmentCode = "DS";
      departmentName = "Drainage & Sewerage Department";
      subcategory = "Blocked Drain / Manhole";
      infrastructureAssetHint = "SEWER_MANHOLE";
    } else if (desc.includes("light") || desc.includes("electric") || desc.includes("pole")) {
      departmentCode = "EL";
      departmentName = "Electricity & Streetlights";
      subcategory = "Streetlight Outage";
      infrastructureAssetHint = "MUNICIPAL_STREETLIGHT";
    } else if (desc.includes("garbage") || desc.includes("waste") || desc.includes("trash")) {
      departmentCode = "SW";
      departmentName = "Solid Waste Management";
      subcategory = "Uncollected Garbage Dump";
      infrastructureAssetHint = "SOLID_WASTE_DUMP";
    }
    return {
      departmentCode,
      departmentName,
      subcategory,
      infrastructureAssetHint,
      predictedOfficeType: "Municipal Ward Office",
      aiRoutingReasoning: "Local fallback classification (start ai-gateway-service on port 8000 for live Vision AI).",
      severity: "HIGH",
      visualScale: "MEDIUM",
      aiEstimatedHours: 24,
      confidence: 0.78,
      providerUsed: "LOCAL_FALLBACK",
      cacheHit: false,
      detectedLabels: ["Outdoors", "Civic"],
    };
  }
  const json = await resp.json();
  if (!json.success) {
    const err = new Error(json.error?.details || json.message || "AI analysis failed");
    err.statusCode = json.statusCode || 500;
    err.errorCode = json.error?.errorCode || "AI_ERROR";
    throw err;
  }
  return json.data;
}

const server = http.createServer(async (req, res) => {
  setCorsHeaders(res);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return;
  }

  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;
  const method = (req.method || "GET").toUpperCase();
  const correlationId = String(req.headers["x-correlation-id"] || `corr-${Date.now()}`);
  const rawBuf = method === "GET" || method === "HEAD" ? Buffer.alloc(0) : await readRawBody(req);
  const bodyStr = pathname.startsWith("/local-s3/") ? "" : rawBuf.toString("utf8");

  try {
    if (method === "GET" && pathname === "/v1/public/health") {
      return sendJson(
        res,
        200,
        envelope(
          {
            mode: USE_LOCAL_STORE ? "local-hybrid" : "aws",
            aiGatewayUrl: process.env.AI_GATEWAY_LOCAL_URL,
            gisLocalUrl: process.env.GIS_LOCAL_URL,
          },
          "JanSetu local API gateway is running.",
          pathname,
          correlationId,
          200
        )
      );
    }

    // GIS service always runs locally in-memory via Turf.js
    if (pathname === "/v1/gis/resolve-jurisdiction") {
      const result = await gisHandler(toApiGwEvent(req, url, bodyStr));
      return sendLambdaResponse(res, result);
    }

    // Local S3 upload/read endpoints when running without AWS credentials
    if (USE_LOCAL_STORE && pathname.startsWith("/local-s3/")) {
      const trackingId = decodeURIComponent(pathname.replace("/local-s3/", ""));
      const rec = getLocalMedia(trackingId);
      if (method === "PUT") {
        if (!rec) return sendJson(res, 404, { error: "Not found" });
        rec.buffer = rawBuf;
        rec.base64 = rawBuf.toString("base64");
        rec.dataUrl = `data:${rec.mimeType};base64,${rec.base64}`;
        rec.status = "READY";
        saveLocalMedia(rec);
        return sendJson(res, 200, { ok: true });
      }
      if (method === "GET") {
        if (!rec) {
          const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="400" height="240" fill="#e2e8f0"/><text x="200" y="115" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#475569">Previous local session image</text><text x="200" y="138" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#64748b">${trackingId.replace(/[^a-zA-Z0-9_-]/g, "")}</text></svg>`;
          res.statusCode = 200;
          res.setHeader("Content-Type", "image/svg+xml");
          return res.end(fallbackSvg);
        }
        res.statusCode = 200;
        res.setHeader("Content-Type", rec.mimeType || "image/jpeg");
        return res.end(rec.buffer);
      }
    }

    if (USE_LOCAL_STORE) {
      if (pathname === "/v1/auth/otp/send" && method === "POST") {
        const reqBody = JSON.parse(bodyStr || "{}");
        return sendJson(
          res,
          200,
          envelope(
            {
              sessionToken: `local_sess_${crypto.randomBytes(6).toString("hex")}`,
              expiresInSeconds: 300,
              resendAvailableInSeconds: 30,
              demoOtpHint: "123456",
              phoneNumber: reqBody.phoneNumber,
            },
            "OTP sent (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }

      if (pathname === "/v1/auth/otp/verify" && method === "POST") {
        // Build a minimal fake JWT so getLocalUserId() can decode "sub" = "cit_local_01" from payload
        const jwtHeader = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
        const jwtPayload = Buffer.from(JSON.stringify({ sub: "cit_local_01", role: "CITIZEN", iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
        const localToken = `${jwtHeader}.${jwtPayload}.local_sig`;
        return sendJson(
          res,
          200,
          envelope(
            {
              accessToken: localToken,
              idToken: localToken,
              refreshToken: "local_refresh_token",
              expiresIn: 3600,
              user: { userId: "cit_local_01", role: "CITIZEN", reputationScore: 100 },
            },
            "Citizen authenticated (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }

      if (pathname === "/v1/auth/officer/login" && method === "POST") {
        const reqBody = JSON.parse(bodyStr || "{}");
        const mail = String(reqBody.email || "").trim().toLowerCase();
        const requestedRole = String(reqBody.role || "").toUpperCase();
        const existingUser = localUsers.get(mail);

        if (requestedRole === "ADMIN" || mail.includes("admin")) {
          if (existingUser && existingUser.password && reqBody.password !== existingUser.password) {
            return sendJson(res, 401, {
              success: false,
              statusCode: 401,
              message: "Invalid admin email or password.",
              data: null,
              error: { errorCode: "UNAUTHORIZED" },
              metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
            });
          }
          return sendJson(
            res,
            200,
            envelope(
              {
                accessToken: "local_officer_token",
                idToken: "local_officer_token",
                refreshToken: "local_refresh_token",
                expiresIn: 3600,
                officer: {
                  officerId: existingUser?.officerId || "off_admin_01",
                  name: existingUser?.name || reqBody.email || "Central Admin",
                  designation: "Central Admin",
                  role: "ADMIN",
                  departmentCode: "RD",
                  officeId: "ALL_HQ",
                  jurisdictionType: "URBAN",
                  districtCode: "ALL",
                },
              },
              "Central Admin authenticated (local mode).",
              pathname,
              correlationId,
              200
            )
          );
        }

        if (!existingUser) {
          return sendJson(res, 401, {
            success: false,
            statusCode: 401,
            message: "Account not registered. Ask Central Admin (for Department Head) or your Department Head (for Lead Officer) to register your email and password.",
            data: null,
            error: { errorCode: "UNAUTHORIZED" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }

        if (existingUser.password && reqBody.password !== existingUser.password) {
          return sendJson(res, 401, {
            success: false,
            statusCode: 401,
            message: "Invalid email or password.",
            data: null,
            error: { errorCode: "UNAUTHORIZED" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }

        const reqDist = String(reqBody.districtCode || "").toUpperCase();
        const reqDept = String(reqBody.departmentCode || "").toUpperCase();
        if (
          (reqDist && existingUser.districtCode && reqDist !== existingUser.districtCode) ||
          (reqDept && existingUser.departmentCode && reqDept !== existingUser.departmentCode) ||
          (requestedRole && existingUser.role && requestedRole !== existingUser.role)
        ) {
          return sendJson(res, 403, {
            success: false,
            statusCode: 403,
            message: `Access denied: this account is registered for ${existingUser.districtCode} • ${existingUser.departmentCode} (${existingUser.role === "FIELD_JE" ? "Lead Officer" : "Department Head"}).`,
            data: null,
            error: { errorCode: "FORBIDDEN" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }

        return sendJson(
          res,
          200,
          envelope(
            {
              accessToken: "local_officer_token",
              idToken: "local_officer_token",
              refreshToken: "local_refresh_token",
              expiresIn: 3600,
              officer: {
                officerId: existingUser.officerId,
                name: existingUser.name,
                designation: existingUser.designation || (existingUser.role === "FIELD_JE" ? "Lead Officer" : "Department Head"),
                role: existingUser.role,
                departmentCode: existingUser.departmentCode,
                officeId: existingUser.officeId,
                jurisdictionType: "URBAN",
                districtCode: existingUser.districtCode,
              },
            },
            "Department officer authenticated (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }

      if (pathname === "/v1/media/presign-upload" && method === "POST") {
        const reqBody = JSON.parse(bodyStr || "{}");
        const trackingId = `med_loc_${crypto.randomBytes(5).toString("hex")}`;
        localMedia.set(trackingId, {
          trackingId,
          mediaType: reqBody.mediaType || "IMAGE",
          mimeType: reqBody.mimeType || "image/jpeg",
          status: "PENDING_UPLOAD",
          base64: "",
          buffer: Buffer.alloc(0),
          dataUrl: "",
        });
        return sendJson(
          res,
          201,
          envelope(
            {
              trackingId,
              uploadMethod: "PUT",
              presignedUrl: `http://127.0.0.1:${PORT}/local-s3/${trackingId}`,
              expiresInSeconds: 180,
              s3ObjectKey: `raw/${trackingId}`,
            },
            "Presigned upload URL generated (local mode).",
            pathname,
            correlationId,
            201
          )
        );
      }

      const mediaMatch = pathname.match(/^\/v1\/media\/([^/]+)$/);
      if (mediaMatch && method === "GET") {
        const rec = getLocalMedia(decodeURIComponent(mediaMatch[1]));
        if (!rec) {
          return sendJson(res, 404, {
            success: false,
            statusCode: 404,
            message: "Media not found.",
            data: null,
            error: { errorCode: "ISSUE_NOT_FOUND" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }
        const mediaUrl = `http://127.0.0.1:${PORT}/local-s3/${rec.trackingId}`;
        return sendJson(
          res,
          200,
          envelope(
            {
              trackingId: rec.trackingId,
              status: rec.status,
              mediaType: rec.mediaType,
              processedUrl: mediaUrl,
              thumbnailUrl: mediaUrl,
              keyframeKeys: [rec.trackingId],
            },
            "Media ready for AI analysis.",
            pathname,
            correlationId,
            200
          )
        );
      }

      if (pathname === "/v1/issues/preview-routing" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        const mediaRec = getLocalMedia(payload.mediaTrackingId);
        if (!mediaRec || mediaRec.status !== "READY") {
          return sendJson(res, 400, {
            success: false,
            statusCode: 400,
            message: "Media not uploaded or not ready.",
            data: null,
            error: { errorCode: "MEDIA_STILL_PROCESSING" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }

        const ai = await callRealAiAnalyze(mediaRec, payload, correlationId);
        mediaRec.ai = ai;
        const gis = await callRealGis(
          payload.latitude,
          payload.longitude,
          ai.departmentCode,
          ai.infrastructureAssetHint,
          correlationId
        );
        const fb = !gis?.territoryMatched
          ? await callAiFallbackOffice(payload, ai, ai.departmentCode, correlationId)
          : null;
        mediaRec.fb = fb;

        return sendJson(
          res,
          200,
          envelope(
            {
              departmentCode: ai.departmentCode,
              departmentName: ai.departmentName,
              subcategory: ai.subcategory,
              severity: ai.severity,
              officeName: gis?.territoryMatched
                ? gis.responsibleOffice.name
                : fb?.officeName || ai.predictedOfficeType,
              officeId: gis?.territoryMatched
                ? gis.responsibleOffice.officeId
                : fb?.officeId || "AI_GEO_FALLBACK",
              districtName: gis?.territoryMatched
                ? gis.district.name
                : fb?.districtName || "Local District",
              hierarchyType: gis?.territoryMatched
                ? gis.hierarchyType
                : fb?.hierarchyType || "URBAN",
              resolutionSource: gis?.territoryMatched ? gis.resolutionSource : "AI_GEO_FALLBACK",
              aiRoutingReasoning: ai.aiRoutingReasoning,
              aiEstimatedHours: ai.aiEstimatedHours,
              confidence: ai.confidence,
              duplicateCandidate: null,
            },
            "Routing preview generated via local AI + GIS.",
            pathname,
            correlationId,
            200
          )
        );
      }

      if (pathname === "/v1/issues" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        const mediaRec = getLocalMedia(payload.mediaTrackingId);
        const ai = mediaRec?.ai || (await callRealAiAnalyze(mediaRec, payload, correlationId));
        const dept = payload.citizenCategoryOverride || ai.departmentCode;
        const gis = await callRealGis(
          payload.latitude,
          payload.longitude,
          dept,
          ai.infrastructureAssetHint,
          correlationId
        );
        const fb = !gis?.territoryMatched
          ? mediaRec?.fb || (await callAiFallbackOffice(payload, ai, dept, correlationId))
          : null;
        const resolvedDistrictName =
          payload.districtName ||
          (gis?.territoryMatched ? gis?.district?.name : fb?.districtName) ||
          "Local District";
        const distCode =
          gis?.territoryMatched && gis?.district?.code
            ? gis.district.code
            : fb?.districtCode && fb.districtCode !== "UNV"
            ? fb.districtCode
            : resolvedDistrictName.slice(0, 3).toUpperCase().replace(/[^A-Z]/g, "") || "LOC";
        const offCode =
          gis?.territoryMatched && gis?.responsibleOffice?.officeCode
            ? gis.responsibleOffice.officeCode
            : fb?.officeCode || "GEN";
        const semanticIssueId = `${distCode}-${offCode}-${dept}-2026-${String(localSeq++).padStart(4, "0")}`;
        const nowIso = new Date().toISOString();
        const deadlineIso = new Date(Date.now() + (ai.aiEstimatedHours || 24) * 3600000).toISOString();
        const mediaUrl = `http://127.0.0.1:${PORT}/local-s3/${mediaRec.trackingId}`;

        const issue = {
          semanticIssueId,
          status: "REPORTED",
          category: ai.departmentName,
          departmentCode: dept,
          subcategory: ai.subcategory,
          severity: ai.severity || "HIGH",
          description: payload.description || "",
          reportedAddress: payload.reportedAddress || resolvedDistrictName || "Reported Site",
          latitude: payload.latitude,
          longitude: payload.longitude,
          hierarchyType: gis?.territoryMatched ? gis.hierarchyType : fb?.hierarchyType || "URBAN",
          districtName: resolvedDistrictName,
          responsibleOffice: gis?.territoryMatched
            ? gis.responsibleOffice.name
            : fb?.officeName || ai.predictedOfficeType,
          officeId: gis?.territoryMatched
            ? gis.responsibleOffice.officeId
            : fb?.officeId || "AI_GEO_FALLBACK",
          resolutionSource: gis?.territoryMatched ? gis.resolutionSource : "AI_GEO_FALLBACK",
          aiConfidenceScore: ai.confidence || 0.9,
          aiEstimatedHours: ai.aiEstimatedHours || 24,
          aiResolutionDeadline: deadlineIso,
          supportCount: 1,
          evidenceCount: 1,
          mergedDuplicatesCount: 0,
          createdByUserId: getLocalUserId(req),
          supporters: [getLocalUserId(req)],
          createdAt: nowIso,
          beforeMedia: { type: mediaRec.mediaType, url: mediaUrl, thumbnail: mediaUrl },
          evidenceClips: [],
          timeline: [{ status: "REPORTED", actor: "Verified Citizen", timestamp: nowIso }],
        };
        localIssues.set(semanticIssueId, issue);
        saveLocalIssues();
        return sendJson(res, 201, envelope(issue, "Civic issue registered (local mode).", pathname, correlationId, 201));
      }

      if (pathname === "/v1/issues/verify-photo" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        if (!payload.mediaTrackingId) {
          return sendJson(res, 400, {
            success: false,
            statusCode: 400,
            message: "mediaTrackingId is required.",
            data: null,
            error: { errorCode: "VALIDATION_ERROR" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }
        return sendJson(
          res,
          200,
          envelope({ isCivicIssue: true, confidence: 0.95 }, "Photo verified as civic issue (local mode).", pathname, correlationId, 200)
        );
      }

      if (pathname === "/v1/issues/my" && method === "GET") {
        const uid = getLocalUserId(req);
        const items = Array.from(localIssues.values())
          .map((i) => {
            const supporters = Array.isArray(i.supporters) ? i.supporters : [];
            const isReported = !i.createdByUserId || i.createdByUserId === uid;
            const isSupported = supporters.includes(uid);
            return {
              ...i,
              isReportedByMe: isReported,
              hasCurrentUserSupported: isSupported,
            };
          })
          .filter((i) => i.isReportedByMe || i.hasCurrentUserSupported)
          .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
        return sendJson(res, 200, envelope(items, "User reported & supported issues fetched (local mode).", pathname, correlationId, 200));
      }

      const supportMatch = pathname.match(/^\/v1\/issues\/([^/]+)\/support$/);
      if (supportMatch && method === "POST") {
        const semanticId = decodeURIComponent(supportMatch[1]);
        const issue = localIssues.get(semanticId);
        if (!issue) {
          return sendJson(res, 404, {
            success: false,
            statusCode: 404,
            message: "Issue not found.",
            data: null,
            error: { errorCode: "ISSUE_NOT_FOUND" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }
        const uid = getLocalUserId(req);
        if (!Array.isArray(issue.supporters)) issue.supporters = [];
        if (issue.supporters.includes(uid)) {
          return sendJson(res, 409, {
            success: false,
            statusCode: 409,
            message: "You are already supporting this issue.",
            data: null,
            error: { errorCode: "DUPLICATE_SUPPORT_BLOCKED" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }
        issue.supporters.push(uid);
        issue.supportCount = Number(issue.supportCount || 1) + 1;
        if (issue.supportCount >= 50) issue.severity = "CRITICAL";
        saveLocalIssues();
        return sendJson(
          res,
          200,
          envelope(
            {
              semanticIssueId: semanticId,
              updatedSupportCount: issue.supportCount,
              isPriorityBumped: issue.severity === "CRITICAL",
            },
            "Issue supported (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }

      const getIssueMatch = pathname.match(/^\/v1\/issues\/([^/]+)$/);
      if (getIssueMatch && method === "GET") {
        const issue = localIssues.get(decodeURIComponent(getIssueMatch[1]));
        if (!issue) {
          return sendJson(res, 404, {
            success: false,
            statusCode: 404,
            message: "Issue not found.",
            data: null,
            error: { errorCode: "ISSUE_NOT_FOUND" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }
        return sendJson(res, 200, envelope(issue, "Issue fetched.", pathname, correlationId, 200));
      }

      if (pathname === "/v1/public/map/pins" && method === "GET") {
        const cat = url.searchParams.get("category");
        const features = Array.from(localIssues.values())
          .filter((i) => i.status !== "CLOSED" && i.status !== "DISCARDED")
          .filter((i) => !cat || cat === "ALL" || i.departmentCode === cat)
          .map((i) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [i.longitude, i.latitude] },
            properties: {
              cluster: false,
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
              redFlagBadge: false,
              flashingRed: false,
            },
          }));
        return sendJson(
          res,
          200,
          envelope({ type: "FeatureCollection", features }, "Active map pins fetched.", pathname, correlationId, 200)
        );
      }

      if (pathname === "/v1/public/scoreboard" && method === "GET") {
        const items = Array.from(localIssues.values());
        return sendJson(
          res,
          200,
          envelope(
            {
              districtCode: url.searchParams.get("districtCode") || "MUM",
              districtName: "Local Testing View",
              totalReported: items.length,
              totalResolved: items.filter((i) => i.status === "CLOSED").length,
              overallSlaCompliancePercent: 100,
              departmentScorecard: [],
              representativeLeaderboard: [],
              recentSocialEscalations: [],
              heatmapPoints: items.map((i) => ({ lat: i.latitude, lng: i.longitude, weight: 1 })),
            },
            "Scoreboard fetched (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }

      // Sprint 2: Workforce, Admin & Voting local routes
      if (pathname === "/v1/workforce/inbox" && method === "GET") {
        const items = Array.from(localIssues.values())
          .filter((i) => i.status !== "DISCARDED")
          .map((i) => ({
            semanticIssueId: i.semanticIssueId,
            status: i.status,
            departmentCode: i.departmentCode,
            category: i.category,
            subcategory: i.subcategory,
            severity: i.severity,
            reportedAddress: i.reportedAddress,
            latitude: i.latitude,
            longitude: i.longitude,
            responsibleOffice: i.responsibleOffice,
            officeName: i.responsibleOffice,
            officeId: i.officeId,
            districtName: i.districtName,
            hierarchyType: i.hierarchyType,
            description: i.description,
            supportCount: i.supportCount,
            evidenceCount: i.evidenceCount,
            aiEstimatedHours: i.aiEstimatedHours,
            aiResolutionDeadline: i.aiResolutionDeadline,
            createdAt: i.createdAt,
            viewedAt: i.viewedAt || null,
            delegatedToName: i.delegatedToName,
            beforeMedia: i.beforeMedia,
            timeline: i.timeline || [],
            redFlag: i.redFlag || null,
            thumbnailUrl: i.beforeMedia?.thumbnail || "",
          }));
        return sendJson(
          res,
          200,
          envelope(
            {
              items,
              analytics: {
                activeTickets: items.filter((x) => x.status !== "CLOSED").length,
                resolvedThisWeek: items.filter((x) => x.status === "CLOSED").length,
                aiSlaCompliancePercent: 92,
                avgFixHours: 18,
                avgAiEstimatedHours: 24,
                breachRiskCount: items.filter((x) => x.status === "REPORTED" || x.status === "REOPENED").length,
                unviewedWarningCount: items.filter((x) => !x.viewedAt).length,
                weeklyTrend: [
                  { day: "Mon", resolved: 2, breached: 0 },
                  { day: "Tue", resolved: 3, breached: 0 },
                  { day: "Wed", resolved: 1, breached: 1 },
                  { day: "Thu", resolved: 4, breached: 0 },
                  { day: "Today", resolved: items.filter((x) => x.status === "CLOSED").length, breached: 0 },
                ],
                jeLeaderboard: [
                  { officerId: "off_local_je_01", name: "JE Santosh Jadhav", wardOrBlock: "Local Ward", slaPercent: 94, avgHours: 16, resolvedCount: 4 },
                  { officerId: "off_local_je_02", name: "JE Priya Deshmukh", wardOrBlock: "Local Block", slaPercent: 89, avgHours: 20, resolvedCount: 2 },
                ],
                hotspots: [],
              },
            },
            "Workforce inbox loaded (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }

      if (pathname === "/v1/workforce/team" && method === "GET") {
        const reqDept = (url.searchParams.get("departmentCode") || "").toUpperCase();
        const reqDist = (url.searchParams.get("districtCode") || "").toUpperCase();
        const customLeads = Array.from(localUsers.values())
          .filter((u) => u.role === "FIELD_JE")
          .filter((u) => !reqDept || (u.departmentCode || "").toUpperCase() === reqDept)
          .filter((u) => !reqDist || reqDist === "ALL" || (u.districtCode || "").toUpperCase() === reqDist)
          .map((u) => ({
            officerId: u.officerId,
            name: u.name,
            email: u.email,
            designation: u.designation || "Lead Officer",
            role: u.role,
            departmentCode: u.departmentCode,
            districtCode: u.districtCode,
            officeId: u.officeId,
            activeTasksCount: Array.from(localIssues.values()).filter(
              (i) => i.delegatedToName === u.name && i.status !== "CLOSED" && i.status !== "DISCARDED"
            ).length,
          }));
        return sendJson(
          res,
          200,
          envelope(
            customLeads,
            "Team roster loaded (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }

      if (pathname === "/v1/workforce/team" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        const email = String(payload.email || "").trim().toLowerCase();
        if (!email || !payload.name || !payload.password) {
          return sendJson(res, 400, {
            success: false,
            statusCode: 400,
            message: "Name, email, and password are required.",
            data: null,
            error: { errorCode: "VALIDATION_ERROR" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }
        const distCode = String(payload.districtCode || "SAN").toUpperCase();
        const deptCode = String(payload.departmentCode || "RD").toUpperCase();
        const officer = {
          officerId: `off_lead_${crypto.randomBytes(4).toString("hex")}`,
          name: String(payload.name).trim(),
          email,
          password: String(payload.password),
          designation: String(payload.designation || "Field Lead Officer").trim(),
          role: "FIELD_JE",
          departmentCode: deptCode,
          districtCode: distCode,
          officeId: `${distCode}_HQ`,
          activeTasksCount: 0,
        };
        localUsers.set(email, officer);
        saveLocalUsers();
        return sendJson(res, 201, envelope(officer, "Lead officer account created.", pathname, correlationId, 201));
      }

      const wfViewMatch = pathname.match(/^\/v1\/workforce\/issues\/([^/]+)\/view$/);
      if (wfViewMatch && method === "POST") {
        const issue = localIssues.get(decodeURIComponent(wfViewMatch[1]));
        if (issue && !issue.viewedAt) {
          issue.viewedAt = new Date().toISOString();
          saveLocalIssues();
        }
        return sendJson(
          res,
          200,
          envelope({ viewedAt: issue?.viewedAt || new Date().toISOString() }, "Marked viewed.", pathname, correlationId, 200)
        );
      }

      const wfProgressMatch = pathname.match(/^\/v1\/workforce\/issues\/([^/]+)\/progress$/);
      if (wfProgressMatch && method === "POST") {
        const issue = localIssues.get(decodeURIComponent(wfProgressMatch[1]));
        if (!issue) {
          return sendJson(res, 404, { success: false, statusCode: 404, message: "Issue not found.", data: null, error: { errorCode: "ISSUE_NOT_FOUND" }, metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" } });
        }
        const payload = JSON.parse(bodyStr || "{}");
        const nextStatus = payload.status || issue.status;
        issue.status = nextStatus;
        issue.timeline.push({
          status: nextStatus,
          actor: payload.actorName || issue.delegatedToName || "Lead Officer",
          note: payload.note || `Status updated to ${nextStatus}`,
          timestamp: new Date().toISOString(),
        });
        saveLocalIssues();
        return sendJson(
          res,
          200,
          envelope({ semanticIssueId: issue.semanticIssueId, status: issue.status, timeline: issue.timeline }, "Progress update posted.", pathname, correlationId, 200)
        );
      }

      if (pathname === "/v1/workforce/delegate" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        const issue = localIssues.get(payload.semanticIssueId);
        if (!issue) {
          return sendJson(res, 404, { success: false, statusCode: 404, message: "Issue not found.", data: null, error: { errorCode: "ISSUE_NOT_FOUND" }, metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" } });
        }
        issue.status = "WORK_ASSIGNED";
        issue.delegatedToName = payload.assigneeOfficerId || "Field Junior Engineer";
        issue.timeline.push({
          status: "WORK_ASSIGNED",
          actor: "Department Head",
          note: `${payload.internalDirective || "Delegated for field action."} (Assigned to: ${issue.delegatedToName})`,
          timestamp: new Date().toISOString(),
        });
        saveLocalIssues();
        return sendJson(res, 200, envelope({ semanticIssueId: issue.semanticIssueId, status: issue.status, delegatedToName: issue.delegatedToName }, "Work order delegated.", pathname, correlationId, 200));
      }

      if (pathname === "/v1/workforce/red-flag" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        const issue = localIssues.get(payload.semanticIssueId);
        if (!issue) {
          return sendJson(res, 404, { success: false, statusCode: 404, message: "Issue not found.", data: null, error: { errorCode: "ISSUE_NOT_FOUND" }, metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" } });
        }
        const dist = haversineMeters(issue.latitude, issue.longitude, Number(payload.officerLatitude || issue.latitude), Number(payload.officerLongitude || issue.longitude));
        const proofUrl = payload.onSiteProofMediaTrackingId ? `http://127.0.0.1:${PORT}/local-s3/${payload.onSiteProofMediaTrackingId}` : "";
        issue.status = "RED_FLAGGED";
        issue.redFlag = {
          reasonCode: payload.reasonCode || "NO_ISSUE_ON_SITE",
          explanation: payload.explanation || "Flagged during on-site inspection.",
          flaggedByOfficerName: "Field Officer",
          flaggedAt: new Date().toISOString(),
          onSiteProofUrl: proofUrl,
          officerLatitude: Number(payload.officerLatitude || issue.latitude),
          officerLongitude: Number(payload.officerLongitude || issue.longitude),
          geofenceDistanceMeters: Math.round(dist * 10) / 10,
        };
        issue.timeline.push({ status: "RED_FLAGGED", actor: "Department Officer", note: issue.redFlag.explanation, timestamp: new Date().toISOString() });
        return sendJson(res, 200, envelope({ semanticIssueId: issue.semanticIssueId, status: issue.status }, "Issue red-flagged.", pathname, correlationId, 200));
      }

      if (pathname === "/v1/workforce/resolve" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        const issue = localIssues.get(payload.semanticIssueId);
        if (!issue) {
          return sendJson(res, 404, { success: false, statusCode: 404, message: "Issue not found.", data: null, error: { errorCode: "ISSUE_NOT_FOUND" }, metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" } });
        }
        const dist = haversineMeters(issue.latitude, issue.longitude, Number(payload.officerLatitude ?? issue.latitude), Number(payload.officerLongitude ?? issue.longitude));
        if (dist > 30) {
          return sendJson(res, 403, {
            success: false,
            statusCode: 403,
            message: `Geofence check failed: you are ${Math.round(dist)}m away (must be <= 30m).`,
            data: null,
            error: { errorCode: "GEOFENCE_DISTANCE_EXCEEDED" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }
        const afterUrl = payload.mediaTrackingId ? `http://127.0.0.1:${PORT}/local-s3/${payload.mediaTrackingId}` : issue.beforeMedia.url;
        issue.status = "PENDING_CITIZEN_VOTE";
        issue.afterMedia = {
          type: "IMAGE",
          url: afterUrl,
          thumbnail: afterUrl,
          submittedBy: issue.delegatedToName || "Department Engineer",
          submittedAt: new Date().toISOString(),
          geofenceDistanceMeters: Math.round(dist * 10) / 10,
          resolutionNotes: payload.resolutionNotes || "Repair completed.",
        };
        issue.voting = {
          votingDeadline: new Date(Date.now() + 48 * 3600000).toISOString(),
          totalVotesCast: 0,
          votesYes: 0,
          votesNo: 0,
          currentApprovalRate: 0,
        };
        localVotes.delete(issue.semanticIssueId);
        issue.timeline.push({ status: "PENDING_CITIZEN_VOTE", actor: issue.delegatedToName || "Department Engineer", note: payload.resolutionNotes, timestamp: new Date().toISOString() });
        saveLocalIssues();
        return sendJson(res, 200, envelope({ semanticIssueId: issue.semanticIssueId, status: issue.status, geofenceDistanceMeters: Math.round(dist * 10) / 10 }, "Resolution submitted for citizen vote.", pathname, correlationId, 200));
      }

      if (pathname === "/v1/admin/fraud-queue" && method === "GET") {
        const queue = Array.from(localIssues.values())
          .filter((i) => i.status === "RED_FLAGGED" && i.redFlag)
          .map((i) => ({
            semanticIssueId: i.semanticIssueId,
            departmentCode: i.departmentCode,
            category: i.category,
            districtName: i.districtName || "Unknown District",
            responsibleOffice: i.responsibleOffice || "",
            reportedAddress: i.reportedAddress,
            latitude: i.latitude,
            longitude: i.longitude,
            reporterCredibilityScore: 95,
            reporterMaskedId: "CIT-LOCAL",
            evidenceCount: i.evidenceCount,
            citizenMedia: i.beforeMedia,
            officerName: i.redFlag.flaggedByOfficerName,
            officerDesignation: "Field Officer",
            reasonCode: i.redFlag.reasonCode,
            explanation: i.redFlag.explanation,
            onSiteProofUrl: i.redFlag.onSiteProofUrl,
            officerLatitude: i.redFlag.officerLatitude,
            officerLongitude: i.redFlag.officerLongitude,
            geofenceDistanceMeters: i.redFlag.geofenceDistanceMeters,
            flaggedAt: i.redFlag.flaggedAt,
          }));
        return sendJson(res, 200, envelope({ queue, killSwitch: localKillSwitch, directory: [], slaBenchmarks: [] }, "Admin fraud queue loaded.", pathname, correlationId, 200));
      }

      const discardMatch = pathname.match(/^\/v1\/admin\/fraud-queue\/([^/]+)\/discard$/);
      if (discardMatch && method === "POST") {
        const issue = localIssues.get(decodeURIComponent(discardMatch[1]));
        if (issue) {
          issue.status = "DISCARDED";
          issue.timeline.push({ status: "DISCARDED", actor: "Platform Admin", timestamp: new Date().toISOString() });
        }
        return sendJson(res, 200, envelope({ semanticIssueId: issue?.semanticIssueId, status: "DISCARDED" }, "Issue discarded.", pathname, correlationId, 200));
      }

      const dismissMatch = pathname.match(/^\/v1\/admin\/fraud-queue\/([^/]+)\/dismiss$/);
      if (dismissMatch && method === "POST") {
        const issue = localIssues.get(decodeURIComponent(dismissMatch[1]));
        if (issue) {
          issue.status = "REOPENED";
          issue.redFlag = null;
          issue.timeline.push({ status: "REOPENED", actor: "Platform Admin (Flag Rejected — Returned to Department)", timestamp: new Date().toISOString() });
        }
        return sendJson(res, 200, envelope({ semanticIssueId: issue?.semanticIssueId, status: "REOPENED" }, "Red flag dismissed.", pathname, correlationId, 200));
      }

      if (pathname === "/v1/admin/department-heads" && method === "GET") {
        const heads = Array.from(localUsers.values())
          .filter((u) => u.role === "DEPT_HEAD")
          .map((u) => ({
            officerId: u.officerId,
            name: u.name,
            email: u.email,
            designation: u.designation,
            role: u.role,
            departmentCode: u.departmentCode,
            districtCode: u.districtCode,
            officeId: u.officeId,
            createdAt: u.createdAt || new Date().toISOString(),
          }));
        return sendJson(res, 200, envelope(heads, "Department heads loaded (local mode).", pathname, correlationId, 200));
      }

      if (pathname === "/v1/admin/department-heads" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        const email = String(payload.email || "").trim().toLowerCase();
        if (!email || !payload.name || !payload.password) {
          return sendJson(res, 400, {
            success: false,
            statusCode: 400,
            message: "Name, email, and password are required.",
            data: null,
            error: { errorCode: "VALIDATION_ERROR" },
            metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
          });
        }
        const distCode = String(payload.districtCode || "SAN").toUpperCase();
        const deptCode = String(payload.departmentCode || "RD").toUpperCase();
        const head = {
          officerId: `off_head_${crypto.randomBytes(4).toString("hex")}`,
          name: String(payload.name).trim(),
          email,
          password: String(payload.password),
          designation: String(payload.designation || "Department Head").trim(),
          role: "DEPT_HEAD",
          departmentCode: deptCode,
          districtCode: distCode,
          officeId: `${distCode}_HQ`,
          createdAt: new Date().toISOString(),
        };
        localUsers.set(email, head);
        saveLocalUsers();
        return sendJson(res, 201, envelope(head, "Department Head account registered.", pathname, correlationId, 201));
      }

      if (pathname === "/v1/admin/social-escalation/kill-switch" && method === "POST") {
        const payload = JSON.parse(bodyStr || "{}");
        localKillSwitch = {
          ...localKillSwitch,
          paused: payload.action === "PAUSE",
          reason: payload.reason || localKillSwitch.reason,
          updatedAt: new Date().toISOString(),
          updatedBy: "Platform Admin",
        };
        return sendJson(res, 200, envelope(localKillSwitch, "Kill switch updated.", pathname, correlationId, 200));
      }

      const ballotMatch = pathname.match(/^\/v1\/voting\/([^/]+)\/ballot$/);
      if (ballotMatch && method === "GET") {
        const semanticId = decodeURIComponent(ballotMatch[1]);
        const issue = localIssues.get(semanticId);
        if (!issue) {
          return sendJson(res, 404, { success: false, statusCode: 404, message: "Ballot not found.", data: null, error: { errorCode: "ISSUE_NOT_FOUND" }, metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" } });
        }
        const votesMap = localVotes.get(semanticId) || new Map();
        const votes = Array.from(votesMap.values());
        const yesVotes = votes.filter((v) => v === "YES_FIXED").length;
        const noVotes = votes.filter((v) => v === "STILL_BROKEN").length;
        const totalVotes = yesVotes + noVotes;
        const approvalRate = totalVotes > 0 ? Math.round((yesVotes / totalVotes) * 1000) / 10 : 0;
        const uid = getLocalUserId(req);
        const userChoice = votesMap.get(uid);
        return sendJson(
          res,
          200,
          envelope(
            {
              semanticIssueId: issue.semanticIssueId,
              location: issue.reportedAddress,
              category: issue.departmentCode,
              departmentName: issue.category,
              responsibleOffice: issue.responsibleOffice,
              votingActive: issue.status === "PENDING_CITIZEN_VOTE",
              remainingSeconds: issue.status === "PENDING_CITIZEN_VOTE" ? 48 * 3600 : 0,
              beforeVisual: { mediaType: issue.beforeMedia.type, url: issue.beforeMedia.url, thumbnail: issue.beforeMedia.thumbnail },
              afterVisual: {
                mediaType: issue.afterMedia?.type || issue.beforeMedia.type,
                url: issue.afterMedia?.url || issue.beforeMedia.url,
                thumbnail: issue.afterMedia?.thumbnail || issue.beforeMedia.thumbnail,
                submittedBy: issue.afterMedia?.submittedBy || "Department Engineer",
                geofenceDistanceMeters: issue.afterMedia?.geofenceDistanceMeters ?? 0,
                resolutionNotes: issue.afterMedia?.resolutionNotes,
              },
              tally: { yesVotes, noVotes, totalVotes, approvalRate },
              hasCurrentUserVoted: Boolean(userChoice),
              userVoteChoice: userChoice,
            },
            "Voting ballot fetched (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }

      const voteMatch = pathname.match(/^\/v1\/voting\/([^/]+)\/vote$/);
      if (voteMatch && method === "POST") {
        const semanticId = decodeURIComponent(voteMatch[1]);
        const issue = localIssues.get(semanticId);
        if (!issue) {
          return sendJson(res, 404, { success: false, statusCode: 404, message: "Issue not found.", data: null, error: { errorCode: "ISSUE_NOT_FOUND" }, metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" } });
        }
        const payload = JSON.parse(bodyStr || "{}");
        if (!localVotes.has(semanticId)) localVotes.set(semanticId, new Map());
        const votesMap = localVotes.get(semanticId);
        const uid = getLocalUserId(req);
        if (votesMap.has(uid)) {
          return sendJson(res, 409, { success: false, statusCode: 409, message: "You have already voted on this issue.", data: null, error: { errorCode: "DUPLICATE_VOTE" }, metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" } });
        }
        votesMap.set(uid, payload.vote === "STILL_BROKEN" ? "STILL_BROKEN" : "YES_FIXED");
        const votes = Array.from(votesMap.values());
        const yesVotes = votes.filter((v) => v === "YES_FIXED").length;
        const noVotes = votes.filter((v) => v === "STILL_BROKEN").length;
        const total = yesVotes + noVotes;
        const approvalRate = total > 0 ? Math.round((yesVotes / total) * 1000) / 10 : 0;
        if (issue.voting) {
          issue.voting.totalVotesCast = total;
          issue.voting.votesYes = yesVotes;
          issue.voting.votesNo = noVotes;
          issue.voting.currentApprovalRate = approvalRate;
        }
        if (total >= 1) {
          const nowIso = new Date().toISOString();
          if (approvalRate > 30) {
            issue.status = "CLOSED";
            issue.timeline = [
              ...(issue.timeline || []),
              { status: "CLOSED", actor: `Citizen Verification (${approvalRate}% Approved)`, timestamp: nowIso },
            ];
          } else {
            issue.status = "REOPENED";
            issue.timeline = [
              ...(issue.timeline || []),
              { status: "REOPENED", actor: `Citizen Verification (${approvalRate}% — Reopened)`, timestamp: nowIso },
            ];
          }
          saveLocalIssues();
        }
        return sendJson(
          res,
          200,
          envelope(
            {
              semanticIssueId: semanticId,
              receiptHash: crypto.createHash("sha256").update(`${semanticId}:${uid}`).digest("hex").slice(0, 16),
              currentTally: { yesVotes, noVotes, approvalRate },
            },
            "Vote recorded (local mode).",
            pathname,
            correlationId,
            200
          )
        );
      }
    }

    // AWS-backed Lambda mode (when AWS credentials are present)
    if (pathname.startsWith("/v1/auth/")) {
      const result = await authHandler(toApiGwEvent(req, url, bodyStr));
      return sendLambdaResponse(res, result);
    }

    if (pathname === "/v1/public/map/pins" || pathname === "/v1/public/scoreboard") {
      const result = await analyticsHandler(toApiGwEvent(req, url, bodyStr));
      return sendLambdaResponse(res, result);
    }

    const needsAuth =
      pathname.startsWith("/v1/media/") ||
      pathname === "/v1/issues/my" ||
      (pathname.startsWith("/v1/issues") && !(method === "GET" && /^\/v1\/issues\/[^/]+$/.test(pathname)));

    let authContext = undefined;
    if (needsAuth) {
      const authResult = await authorizerHandler({
        headers: req.headers,
        rawPath: pathname,
        requestContext: { http: { method, path: pathname } },
      });
      if (!authResult?.isAuthorized) {
        return sendJson(res, 401, {
          success: false,
          statusCode: 401,
          message: "Unauthorized",
          data: null,
          error: { errorCode: "UNAUTHORIZED", details: "Invalid or missing Bearer token." },
          metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
        });
      }
      authContext = authResult.context;
    }

    if (pathname.startsWith("/v1/media/")) {
      const result = await mediaHandler(toApiGwEvent(req, url, bodyStr, authContext));
      return sendLambdaResponse(res, result);
    }

    if (pathname.startsWith("/v1/issues")) {
      const result = await issueHandler(toApiGwEvent(req, url, bodyStr, authContext));
      return sendLambdaResponse(res, result);
    }

    return sendJson(res, 501, {
      success: false,
      statusCode: 501,
      message: `Route ${method} ${pathname} is not implemented yet.`,
      data: null,
      error: { errorCode: "NOT_IMPLEMENTED", details: "Service not yet implemented." },
      metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
    });
  } catch (err) {
    const statusCode = err?.statusCode || 500;
    return sendJson(res, statusCode, {
      success: false,
      statusCode,
      message: err instanceof Error ? err.message : "Local API gateway error.",
      data: null,
      error: { errorCode: err?.errorCode || "INTERNAL_ERROR", details: err instanceof Error ? err.message : String(err) },
      metadata: { timestamp: new Date().toISOString(), correlationId, path: pathname, version: "v1" },
    });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(
    `JanSetu local API gateway listening on http://127.0.0.1:${PORT} (mode=${USE_LOCAL_STORE ? "local-hybrid" : "aws"})`
  );
});
