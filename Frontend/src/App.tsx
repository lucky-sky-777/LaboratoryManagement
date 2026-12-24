import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from "react-router";
import { LinkAdapterProvider, ToastProvider } from "@/components/lg";
import HomePage from "./features/home/pages/HomePage";
import LandingPage from "./features/landing/pages/LandingPage";
import { QrEquipmentPage } from "./features/organizations/pages/QrEquipmentPage";
import SignInPage from "./features/auth/pages/SignInPage";
import SignUpPage from "./features/auth/pages/SignUpPage";
import OAuth2RedirectPage from "./features/auth/pages/OAuth2RedirectPage";
import { ProtectedRoute } from "./routes/ProtedtecRoute";
import { tokenStorage } from "./utils/TokenStorage";

import { AuthProvider } from "./features/auth/context/AuthContext";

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
	return (
		<AuthProvider>
			<BrowserRouter>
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

							{/* Điều hướng các đường dẫn không tồn tại */}
							<Route path="*" element={<Navigate to="/" replace />} />
						</Routes>
					</ToastProvider>
				</LinkAdapterProvider>
			</BrowserRouter>
		</AuthProvider>
	);
}

export default App;
