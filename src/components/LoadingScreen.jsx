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
            <div className="fixed inset-0 z-[10000] flex flex-col items-center justify-center bg-loaderBg pointer-events-auto" role="status" aria-live="polite" aria-busy="true">
                <div className="relative mb-8 flex h-28 w-56 items-center justify-center">
                    <div className="absolute h-28 w-28 rounded-full border border-cyan-300/20 animate-spin" />
                    <div className="absolute h-20 w-20 rounded-full border border-dashed border-secondary/40 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '3s' }} />
                    <div className="absolute h-3 w-3 rounded-full bg-cyan-300 shadow-[0_0_20px_rgba(32,201,226,0.9)] animate-ping" />
                    <div className="relative flex space-x-6">
                    <div
                        className="h-8 w-8 rounded bg-loader shadow-[0_15px_35px_rgba(32,201,226,0.2)]
                                  animate-box-bounce-1 transform perspective-[100px] rotate-x-[10deg] rotate-y-[10deg]
                                  transition-all duration-300"
                    />
                    <div
                        className="h-8 w-8 rounded bg-loader shadow-[0_15px_35px_rgba(32,201,226,0.2)]
                                  animate-box-bounce-2 transform perspective-[100px] rotate-x-[10deg] rotate-y-[10deg]
                                  transition-all duration-300"
                    />
                    <div
                        className="h-8 w-8 rounded bg-loader shadow-[0_15px_35px_rgba(32,201,226,0.2)]
                                  animate-box-bounce-3 transform perspective-[100px] rotate-x-[10deg] rotate-y-[10deg]
                                  transition-all duration-300"
                    />
                    </div>
                </div>

                <div className="text-xs font-mono text-gray-300">
                    Syncing portfolio data<span className="animate-blink">.</span><span className="animate-blink" style={{ animationDelay: '160ms' }}>.</span><span className="animate-blink" style={{ animationDelay: '320ms' }}>.</span>
                </div>
                <div className="mt-4 h-1 w-48 overflow-hidden rounded-full bg-cyan-200/10" aria-hidden="true">
                    <div className="loading-sweep h-full w-1/2 rounded-full bg-cyan-300 shadow-[0_0_14px_rgba(32,201,226,0.8)]" />
                </div>
            </div>
            )}
            {children}
        </>
    );
};

export default LoadingScreen;
