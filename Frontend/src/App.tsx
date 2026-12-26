import { useEffect, useRef } from "react";
import { useTheme } from "./hooks/useTheme";
import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useNavigationType } from "react-router";
import { MotionConfig } from "motion/react";
import { LinkAdapterProvider, SmoothScroll, ToastProvider, useLenis } from "@/components/lg";
import HomePage from "./features/home/pages/HomePage";
import LandingPage from "./features/landing/pages/LandingPage";
import { QrEquipmentPage } from "./features/organizations/pages/QrEquipmentPage";
import SignInPage from "./features/auth/pages/SignInPage";
import SignUpPage from "./features/auth/pages/SignUpPage";
import OAuth2RedirectPage from "./features/auth/pages/OAuth2RedirectPage";
import { ProtectedRoute } from "./routes/ProtedtecRoute";
import { NotFoundPage } from "./routes/RouteStatusView";
import { tokenStorage } from "./utils/TokenStorage";
import {
	applyAppearanceSettings,
	useSystemSettings,
} from "./features/settings/systemSettings";

import { AuthProvider } from "./features/auth/context/AuthContext";

function RouteScrollReset() {
	const { pathname, hash } = useLocation();
	const navigationType = useNavigationType();
	const lenis = useLenis();
	const prevPathnameRef = useRef(pathname);

	useEffect(() => {
		if (prevPathnameRef.current === pathname) return;
		prevPathnameRef.current = pathname;
		if (hash || navigationType === "POP") return;

		if (lenis) {
			lenis.reset();
			lenis.scrollTo(0, { immediate: true, force: true });
		} else {
			window.scrollTo({ top: 0, left: 0, behavior: "auto" });
		}
	}, [pathname, hash, navigationType, lenis]);

	return null;
}

function RootShell() {
	const location = useLocation();
	if (location.pathname === "/" && !tokenStorage.hasTokens()) {
		return <LandingPage />;
	}
	return (
		<ProtectedRoute>
			<HomePage />
		</ProtectedRoute>
	);
}

function App() {
	const { settings } = useSystemSettings();
	const { theme } = useTheme();

	useEffect(() => {
		applyAppearanceSettings(settings);
	}, [settings, theme]);

	return (
		<MotionConfig reducedMotion={settings.reduceMotion ? "always" : "user"}>
		<AuthProvider>
			<BrowserRouter>
				<SmoothScroll>
					<RouteScrollReset />
					<LinkAdapterProvider component={({ href, ...p }) => <Link to={href} {...p} />}>
						<ToastProvider>
							<Routes>
								{/* Public Routes */}
								<Route path="/landing" element={<LandingPage />} />
								<Route path="/signin" element={<SignInPage />} />
								<Route path="/signup" element={<SignUpPage />} />
								<Route path="/oauth2-signin-redirect" element={<OAuth2RedirectPage />} />

								{/* Shared App Shell keeps HomePage and Header mounted across views */}
								<Route element={<RootShell />}>
									<Route path="/" element={null} />
									<Route path="/laboratories" element={null} />
									<Route path="/laboratories/:id" element={null} />
									<Route path="/laboratories/:id/:tab" element={null} />
									<Route path="/requests" element={null} />
									<Route path="/invites" element={null} />
									<Route path="/borrows" element={null} />
									<Route path="/bookings" element={null} />
									<Route path="/settings" element={null} />
									<Route path="/profile" element={null} />
								</Route>

								<Route path="/laboratories/requests" element={<Navigate to="/requests" replace />} />
								<Route path="/join-requests" element={<Navigate to="/requests" replace />} />

								<Route element={<ProtectedRoute />}>
									<Route path="/qr/:qrCode" element={<QrEquipmentPage />} />
								</Route>

								{/* Trang thông báo đường dẫn không tồn tại */}
								<Route path="*" element={<NotFoundPage />} />
							</Routes>
						</ToastProvider>
					</LinkAdapterProvider>
				</SmoothScroll>
			</BrowserRouter>
		</AuthProvider>
		</MotionConfig>
	);
}

export default App;
