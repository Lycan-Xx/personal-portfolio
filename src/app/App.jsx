import React, { Suspense, useState, useEffect } from "react";
import { CustomThemeProvider } from "../components/theme/ThemeProvider";
import { ErrorBoundary } from "../components/ErrorBoundary";

import { Home } from "../pages/Home";
import LoadingScreen from '../components/LoadingScreen';
import About from '../components/about/About';
import { Works } from '../components/works/Works';
import ContentHub from '../components/content/ContentHub';
import { Contact } from '../components/contact/Contact';
import VideoBackground from '../components/background/VideoBackground';
import { Admin } from '../pages/Admin';
import Experience from '../components/experience/Experience';

// Simple loading fallback
const SuspenseFallback = () => (
  <div className="min-h-[50vh]" />
);

export const App = () => {
	const [currentPath, setCurrentPath] = useState(window.location.pathname);

	// Listen for route changes
	useEffect(() => {
		const handlePopState = () => setCurrentPath(window.location.pathname);
		window.addEventListener('popstate', handlePopState);
		return () => window.removeEventListener('popstate', handlePopState);
	}, []);

	// Admin panel route
	if (currentPath === '/admin') {
		return (
			<ErrorBoundary>
				<Admin />
			</ErrorBoundary>
		);
	}

	return (
		<LoadingScreen blockForVideo={false} waitForContent contentTimeout={15000} videoTimeout={2500}>
			<ErrorBoundary>
				<CustomThemeProvider>
					<div className="portfolio-shell">
					{/* <Navbar /> */}
					<main>
						<Home />
						<div className="relative">
							<Suspense fallback={<SuspenseFallback />}>
								<VideoBackground />
								<About />
								<Experience />
								<Works />
								<ContentHub />
								<Contact />
							</Suspense>
						</div>
					</main>
					
					{/* Footer text */}
					<footer
						className="py-8 text-center text-sm text-gray-400/60 hover:text-cyan-400 transition-colors duration-300 font-mono"
					>
						Lycan-Xx says hi... 👾
					</footer>
					</div>
				</CustomThemeProvider>
			</ErrorBoundary>
		</LoadingScreen>
	);
};
