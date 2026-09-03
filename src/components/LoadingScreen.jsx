import React, { useState, useEffect } from 'react';

const MIN_DISPLAY_TIME = 900;

const LoadingScreen = ({ children, blockForVideo = true, videoTimeout = 3500, waitForContent = false, contentTimeout = 15000 }) => {
    const [loading, setLoading] = useState(blockForVideo || waitForContent);

    useEffect(() => {
        let settled = false;
        let releaseTimer;
        const startedAt = Date.now();
        const finalize = () => {
            if (settled) return;
            const remaining = MIN_DISPLAY_TIME - (Date.now() - startedAt);
            if (remaining > 0) {
                releaseTimer = setTimeout(finalize, remaining);
                return;
            }
            settled = true;
            setLoading(false);
        };

        // Always fallback after a short delay to avoid stuck loading screen
        const fallback = setTimeout(() => {
            finalize();
        }, waitForContent ? contentTimeout : Math.max(1500, videoTimeout));

        if ((!blockForVideo && !waitForContent) || typeof window === 'undefined') {
            // not blocking or SSR
            finalize();
            clearTimeout(fallback);
            return () => clearTimeout(fallback);
        }

        // Listen for video readiness events emitted by VideoBackground
        const onReady = (e) => {
            if (e?.detail?.loaded) {
                clearTimeout(fallback);
                finalize();
            } else if (e?.detail?.error) {
                // video failed; don't block indefinitely
                clearTimeout(fallback);
                finalize();
            }
        };

        window.addEventListener('video:ready', onReady);

        const onContentReady = () => {
            clearTimeout(fallback);
            finalize();
        };

        if (waitForContent) {
            window.addEventListener('content:ready', onContentReady);
        }

        return () => {
            window.removeEventListener('video:ready', onReady);
            window.removeEventListener('content:ready', onContentReady);
            clearTimeout(fallback);
            clearTimeout(releaseTimer);
        };
    }, [blockForVideo, videoTimeout, waitForContent, contentTimeout]);

    return (
        <>
            {loading && (
            <div className="fixed inset-0 bg-loaderBg/90 backdrop-blur-sm z-50 flex flex-col justify-center items-center pointer-events-none" role="status" aria-live="polite">
                <div className="flex space-x-6 mb-8">
                    <div 
                        className="w-8 h-8 bg-loader rounded shadow-[0_15px_35px_rgba(32,201,226,0.2)] 
                                  animate-box-bounce-1 transform perspective-[100px] rotate-x-[10deg] rotate-y-[10deg]
                                  transition-all duration-300"
                    />
                    <div 
                        className="w-8 h-8 bg-loader rounded shadow-[0_15px_35px_rgba(32,201,226,0.2)] 
                                  animate-box-bounce-2 transform perspective-[100px] rotate-x-[10deg] rotate-y-[10deg]
                                  transition-all duration-300"
                    />
                    <div 
                        className="w-8 h-8 bg-loader rounded shadow-[0_15px_35px_rgba(32,201,226,0.2)] 
                                  animate-box-bounce-3 transform perspective-[100px] rotate-x-[10deg] rotate-y-[10deg]
                                  transition-all duration-300"
                    />
                </div>
                
                {/* Simple loading indicator */}
                <div className="text-xs text-gray-400 font-mono">
                    Syncing portfolio data...
                </div>
            </div>
            )}
            {children}
        </>
    );
};

export default LoadingScreen;
