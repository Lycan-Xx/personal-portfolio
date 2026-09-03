import React, { useState, useEffect, useRef } from 'react';

const VIDEO_SRC = 'https://res.cloudinary.com/cloudinary-lycan-xx/video/upload/q_auto:eco,vc_auto,w_1280,c_limit/v1742216068/video_compressed-for-testing_fkyn7j.mp4';
const VIDEO_POSTER = 'https://res.cloudinary.com/cloudinary-lycan-xx/video/upload/so_0,q_auto,w_1280,c_limit/v1742216068/video_compressed-for-testing_fkyn7j.jpg';

const VideoBackground = () => {
	const videoRef = useRef(null);
	const [isLoaded, setIsLoaded] = useState(false);
	const [videoEnabled, setVideoEnabled] = useState(false);
	const [isDocumentHidden, setIsDocumentHidden] = useState(false);

	useEffect(() => {
		const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
		const motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)');
		const compactViewport = window.matchMedia('(max-width: 767px)');

		const updateEligibility = () => {
			const slowConnection = connection && ['slow-2g', '2g', '3g'].includes(connection.effectiveType);
			setVideoEnabled(!motionReduced.matches && !compactViewport.matches && !connection?.saveData && !slowConnection);
		};

		updateEligibility();
		motionReduced.addEventListener?.('change', updateEligibility);
		compactViewport.addEventListener?.('change', updateEligibility);
		connection?.addEventListener?.('change', updateEligibility);

		return () => {
			motionReduced.removeEventListener?.('change', updateEligibility);
			compactViewport.removeEventListener?.('change', updateEligibility);
			connection?.removeEventListener?.('change', updateEligibility);
		};
	}, []);

	useEffect(() => {
		const handleVisibility = () => setIsDocumentHidden(document.hidden);
		document.addEventListener('visibilitychange', handleVisibility);
		return () => document.removeEventListener('visibilitychange', handleVisibility);
	}, []);

	useEffect(() => {
		if (videoRef.current) {
			if (isDocumentHidden || !videoEnabled) videoRef.current.pause();
			else videoRef.current.play().catch(() => {});
		}
	}, [isDocumentHidden, videoEnabled]);

	const handleLoaded = () => {
		setIsLoaded(true);
		window.dispatchEvent(new CustomEvent('video:ready', { detail: { loaded: true } }));
	};

	const handleError = () => {
		setIsLoaded(false);
		window.dispatchEvent(new CustomEvent('video:ready', { detail: { loaded: false, error: true } }));
	};

	return (
		<div className="fixed top-0 left-0 w-screen h-screen overflow-hidden -z-10" aria-hidden="true">
			{/* Dark overlay */}
			<div className="absolute inset-0 bg-black/50 z-10"></div>

			{/* Fallback gradient background if video fails or is not yet loaded */}
			<div className="absolute inset-0 bg-gradient-to-br from-dark-DEFAULT via-blue-900/30 to-purple-900/30 -z-20"></div>

			{/* The poster gives the hero an immediate visual while the optional video buffers. */}
			{videoEnabled && (
				<img
					src={VIDEO_POSTER}
					alt=""
					className={`absolute w-full h-full object-cover transition-opacity duration-700 ${isLoaded ? 'opacity-0' : 'opacity-100'}`}
					decoding="async"
					aria-hidden="true"
				/>
			)}

			{videoEnabled && (
				<video
					ref={videoRef}
					className={`absolute w-full h-full object-cover transition-opacity duration-700 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
					autoPlay
					loop
					muted
					playsInline
					preload="metadata"
					poster={VIDEO_POSTER}
					onLoadedData={handleLoaded}
					onError={handleError}
				>
					<source src={VIDEO_SRC} type="video/mp4" />
					Your browser does not support the video tag.
				</video>
			)}
		</div>
	);
};

export default VideoBackground;
