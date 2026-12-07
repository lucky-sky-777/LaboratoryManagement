import { BrowserRouter, Routes, Route, Navigate, Link } from "react-router";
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

function RootEntry() {
	if (!tokenStorage.hasTokens()) {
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
							<Route path="/" element={<RootEntry />} />
							<Route path="/landing" element={<LandingPage />} />
							<Route path="/signin" element={<SignInPage />} />
							<Route path="/signup" element={<SignUpPage />} />
							<Route path="/oauth2-signin-redirect" element={<OAuth2RedirectPage />} />

							{/* Protected Routes: Bất kỳ route nào nằm trong này đều bị kiểm tra localStorage */}
							<Route element={<ProtectedRoute />}>
								<Route path="/laboratories" element={<HomePage />} />
								<Route path="/laboratories/:id" element={<HomePage />} />
								<Route path="/laboratories/:id/:tab" element={<HomePage />} />
								<Route path="/requests" element={<HomePage />} />
								<Route path="/invites" element={<HomePage />} />
								<Route path="/borrows" element={<HomePage />} />
								<Route path="/bookings" element={<HomePage />} />
								<Route path="/laboratories/requests" element={<Navigate to="/requests" replace />} />
								<Route path="/join-requests" element={<Navigate to="/requests" replace />} />
								<Route path="/settings" element={<HomePage />} />
								<Route path="/profile" element={<HomePage />} />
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
