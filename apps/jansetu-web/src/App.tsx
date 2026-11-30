import React, {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { AuthModal } from "./components/auth/AuthModal";
import {
  LiveCaptureModal,
  type CaptureModalMode,
} from "./components/camera/LiveCaptureModal";
import {
  RuralOfflineBanner,
  TraceableErrorToast,
} from "./components/common/StatusBadge";
import { MobileBottomDock } from "./components/layout/MobileBottomDock";
import { useAuth } from "./hooks/useAuth";
import { useGeolocation } from "./hooks/useGeolocation";
import { useTranslator } from "./i18n/translations";
import { CitizenHomeMapPage } from "./pages/CitizenHomeMapPage";
import { IssueDetailPage } from "./pages/IssueDetailPage";
import { MyActivityPage } from "./pages/MyActivityPage";
import { NotificationsPage } from "./pages/NotificationsPage";
import { VotePage } from "./pages/VotePage";
import type {
  AuthTokenResponse,
  Locale,
  MediaStatusResponse,
} from "./types/api";

const PublicScoreboardPage = React.lazy(() =>
  import("./pages/PublicScoreboardPage").then((m) => ({
    default: m.PublicScoreboardPage,
  }))
);

const OfficerPortalPage = React.lazy(() =>
  import("./pages/OfficerPortalPage").then((m) => ({
    default: m.OfficerPortalPage,
  }))
);

const AdminFraudQueuePage = React.lazy(() =>
  import("./pages/AdminFraudQueuePage").then((m) => ({
    default: m.AdminFraudQueuePage,
  }))
);

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const { user, setSession, logout } = useAuth();
  const {
    latitude,
    longitude,
    accuracy,
    isWeakSignal,
    refreshLocation,
    setSimulatedLocation,
  } = useGeolocation(true);

  const [locale, setLocale] = useState<Locale>(() => {
    const saved = localStorage.getItem("jansetu_locale");
    return saved === "hi" || saved === "mr" ? saved : "en";
  });
  const t = useTranslator(locale);

  const [offline, setOffline] = useState(
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [pendingVerifyCount, setPendingVerifyCount] = useState(1);

  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"CITIZEN" | "OFFICER" | "ADMIN">("CITIZEN");
  const [authReason, setAuthReason] = useState<string | null>(null);
  const pendingActionRef = useRef<(() => void) | null>(null);

  const [captureOpen, setCaptureOpen] = useState(false);
  const [captureMode, setCaptureMode] = useState<CaptureModalMode>("NEW_ISSUE");
  const [captureTargetId, setCaptureTargetId] = useState<string | undefined>(
    undefined
  );
  const officerProofCallbackRef = useRef<
    ((trackingId: string, previewUrl: string) => void) | null
  >(null);

  const [toastError, setToastError] = useState<{
    message: string;
    code?: string;
    correlationId?: string;
  } | null>(null);

  useEffect(() => {
    localStorage.setItem("jansetu_locale", locale);
  }, [locale]);

  useEffect(() => {
    const goOnline = () => setOffline(false);
    const goOffline = () => setOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  const showApiError = useCallback(
    (message: string, code?: string, correlationId?: string) => {
      setToastError({ message, code, correlationId });
    },
    []
  );

  const openAuthModal = useCallback(
    (
      reason?: string,
      tab: "CITIZEN" | "OFFICER" | "ADMIN" = "CITIZEN",
      onAfterAuth?: () => void
    ) => {
      setAuthReason(reason ?? null);
      setAuthTab(tab);
      pendingActionRef.current = onAfterAuth ?? null;
      setAuthOpen(true);
    },
    []
  );

  const handleAuthenticated = (
    payload: AuthTokenResponse,
    phoneMasked?: string
  ) => {
    const signedUser = setSession(payload, phoneMasked);
    if (signedUser.role === "ADMIN") {
      pendingActionRef.current = null;
      navigate("/admin");
      return;
    }
    if (
      signedUser.role === "DEPT_HEAD" ||
      signedUser.role === "OFFICE_HEAD" ||
      signedUser.role === "FIELD_JE"
    ) {
      pendingActionRef.current = null;
      navigate("/officer");
      return;
    }
    const nextAction = pendingActionRef.current;
    pendingActionRef.current = null;
    if (nextAction) nextAction();
  };

  const openNewReportFlow = useCallback(() => {
    const launch = () => {
      setCaptureMode("NEW_ISSUE");
      setCaptureTargetId(undefined);
      setCaptureOpen(true);
    };
    if (!user) {
      openAuthModal(
        "Verify your +91 mobile number (SHA-256 hashed) to submit a live civic report.",
        "CITIZEN",
        launch
      );
      return;
    }
    launch();
  }, [user, openAuthModal]);

  const openAddEvidenceFlow = useCallback(
    (semanticId: string) => {
      const launch = () => {
        setCaptureMode("ADD_EVIDENCE");
        setCaptureTargetId(semanticId);
        setCaptureOpen(true);
      };
      if (!user) {
        openAuthModal(
          "Verify your +91 mobile number to attach live camera evidence.",
          "CITIZEN",
          launch
        );
        return;
      }
      launch();
    },
    [user, openAuthModal]
  );

  const openOfficerProofFlow = useCallback(
    (onReady: (trackingId: string, previewUrl: string) => void) => {
      officerProofCallbackRef.current = onReady;
      setCaptureMode("OFFICER_PROOF");
      setCaptureTargetId(undefined);
      setCaptureOpen(true);
    },
    []
  );

  const handleMediaReadyForOfficer = (
    media: MediaStatusResponse,
    previewUrl: string
  ) => {
    officerProofCallbackRef.current?.(media.trackingId, previewUrl);
    officerProofCallbackRef.current = null;
  };

  // Show bottom 5-tab navigation on Stitch mobile_tab routes
  const showBottomDock =
    location.pathname === "/" ||
    location.pathname === "/activity" ||
    location.pathname === "/notifications";

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <RuralOfflineBanner visible={offline} text={t("noNetworkToast")} />

      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center bg-surface">
            <div className="px-5 py-3 rounded-2xl bg-surface-container-lowest shadow-card text-xs font-bold text-primary animate-pulse">
              Loading JanSetu...
            </div>
          </div>
        }
      >
        <Routes>
          <Route
            path="/"
            element={
              <CitizenHomeMapPage
                locale={locale}
                onLocaleChange={setLocale}
                user={user}
                userLat={latitude}
                userLng={longitude}
                gpsAccuracy={accuracy}
                isWeakSignal={isWeakSignal}
                onRecenterGps={refreshLocation}
                onSimulateRegion={setSimulatedLocation}
                onOpenAuth={(reason, tab) => openAuthModal(reason, tab)}
                onOpenNewReport={openNewReportFlow}
                onApiError={showApiError}
                refreshSignal={refreshSignal}
                onPinsCountUpdate={setPendingVerifyCount}
              />
            }
          />
          <Route
            path="/issue/:semanticId"
            element={
              <IssueDetailPage
                locale={locale}
                onLocaleChange={setLocale}
                user={user}
                userLat={latitude}
                userLng={longitude}
                onOpenAuth={(reason, tab) => openAuthModal(reason, tab)}
                onOpenAddEvidence={openAddEvidenceFlow}
                onOpenOfficerProofCapture={openOfficerProofFlow}
                onDataChanged={() => setRefreshSignal((s) => s + 1)}
                onApiError={showApiError}
              />
            }
          />
          <Route
            path="/activity"
            element={
              <MyActivityPage
                locale={locale}
                onLocaleChange={setLocale}
                user={user}
                onOpenAuth={(reason, tab) => openAuthModal(reason, tab)}
                onApiError={showApiError}
                refreshSignal={refreshSignal}
              />
            }
          />
          <Route
            path="/notifications"
            element={
              <NotificationsPage
                locale={locale}
                onLocaleChange={setLocale}
                user={user}
                onOpenAuth={(reason, tab) => openAuthModal(reason, tab)}
              />
            }
          />
          <Route
            path="/vote/:semanticId"
            element={
              <VotePage
                locale={locale}
                onLocaleChange={setLocale}
                user={user}
                onRequireCitizenAuth={(reason) =>
                  openAuthModal(reason, "CITIZEN")
                }
                onOpenAttachBrokenPhoto={openAddEvidenceFlow}
                onOpenAuth={() => openAuthModal(undefined, "CITIZEN")}
                onDataChanged={() => setRefreshSignal((s) => s + 1)}
                onApiError={showApiError}
              />
            }
          />
          <Route
            path="/dashboard"
            element={
              <PublicScoreboardPage
                locale={locale}
                onLocaleChange={setLocale}
                user={user}
                onOpenAuth={(reason, tab) => openAuthModal(reason, tab)}
                onApiError={showApiError}
              />
            }
          />
          <Route
            path="/officer"
            element={
              <OfficerPortalPage
                user={user}
                userLat={latitude}
                userLng={longitude}
                gpsAccuracy={accuracy}
                onSimulateOfficerGps={setSimulatedLocation}
                onOpenOfficerLogin={() =>
                  openAuthModal(
                    "Sign in with Department Head, Office Head, or Field JE credentials.",
                    "OFFICER"
                  )
                }
                onLogout={() => {
                  logout();
                  navigate("/");
                }}
                onOpenLiveCameraProof={openOfficerProofFlow}
                onApiError={showApiError}
                onDataChanged={() => setRefreshSignal((s) => s + 1)}
              />
            }
          />
          <Route
            path="/admin"
            element={
              <AdminFraudQueuePage
                user={user}
                onOpenAdminLogin={() =>
                  openAuthModal(
                    "Sign in with Central Admin email and password.",
                    "ADMIN"
                  )
                }
                onLogout={() => {
                  logout();
                  navigate("/");
                }}
                onApiError={showApiError}
                onDataChanged={() => setRefreshSignal((s) => s + 1)}
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>

      {showBottomDock && (
        <MobileBottomDock
          locale={locale}
          pendingVerifyCount={pendingVerifyCount}
          user={user}
          onOpenReportCamera={openNewReportFlow}
          onOpenProfileMenu={() => openAuthModal(undefined, "CITIZEN")}
        />
      )}

      <AuthModal
        open={authOpen}
        locale={locale}
        currentUser={user}
        initialTab={authTab}
        reasonBanner={authReason}
        onLocaleChange={setLocale}
        onClose={() => setAuthOpen(false)}
        onLogout={() => {
          logout();
          setAuthOpen(false);
        }}
        onAuthenticated={handleAuthenticated}
      />

      <LiveCaptureModal
        open={captureOpen}
        mode={captureMode}
        locale={locale}
        initialLat={latitude}
        initialLng={longitude}
        gpsAccuracy={accuracy}
        targetSemanticId={captureTargetId}
        onClose={() => setCaptureOpen(false)}
        onIssueCreated={() => setRefreshSignal((s) => s + 1)}
        onEvidenceAdded={() => setRefreshSignal((s) => s + 1)}
        onMediaReadyForOfficer={handleMediaReadyForOfficer}
      />

      {toastError && (
        <TraceableErrorToast
          message={toastError.message}
          code={toastError.code}
          correlationId={toastError.correlationId}
          onDismiss={() => setToastError(null)}
        />
      )}
    </div>
  );
}
