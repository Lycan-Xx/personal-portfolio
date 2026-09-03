import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';

import GithubTab from '../github/GithubStats';
import WritingTab from '../blog/BlogFeed';
import VideosTab from '../youtube/YoutubeFeed';

const tabs = [
  { key: 'github', label: '< GitHub />' },
  { key: 'writing', label: '< Writing />' },
  { key: 'videos', label: '< Videos />' },
];

const ContentHub = () => {
  const [activeTab, setActiveTab] = useState('github');
  const [loadStates, setLoadStates] = useState({ github: 'loading', writing: 'loading', videos: 'loading' });
  const [ref, inView] = useInView({ triggerOnce: true, threshold: 0.05 });

  const updateLoadState = useCallback((key, state) => {
    setLoadStates((previous) => ({ ...previous, [key]: state }));
  }, []);

  useEffect(() => {
    const states = Object.values(loadStates);
    if (states.every((state) => state === 'success' || state === 'error')) {
      window.dispatchEvent(new CustomEvent('content:ready', {
        detail: { success: states.every((state) => state === 'success') },
      }));
    }
  }, [loadStates]);

  const renderTab = (tab) => {
    const props = { onLoadStatus: (state) => updateLoadState(tab.key, state) };
    if (tab.key === 'github') return <GithubTab {...props} />;
    if (tab.key === 'writing') return <WritingTab {...props} />;
    return <VideosTab {...props} />;
  };

  return (
    <section
      ref={ref}
      id="content-hub"
      className="relative py-16 sm:py-20 px-0 md:px-4 z-20"
    >
      <div className="w-full max-w-[86rem] mx-auto relative">
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-none md:rounded-3xl shadow-lg shadow-cyan-400/5" />

        <div className="relative p-6 md:p-10 z-10">
          {/* Section heading */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.6 }}
            className="mb-10 text-start"
          >
            <h2
              className="font-bold text-white relative inline-block pb-2 after:content-[''] after:absolute after:bottom-0 after:left-0 after:w-2/3 after:h-1 after:bg-cyan-400"
              style={{ fontFamily: 'ChocoCooky', fontSize: 'clamp(32px, 4.5vw, 44px)' }}
            >
              Content Hub
            </h2>
          </motion.div>

          {/* Tab bar */}
          <div className="flex gap-6 mb-8 border-b border-gray-700/50 pb-0" role="tablist" aria-label="Content sources">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                id={`content-tab-${tab.key}`}
                role="tab"
                aria-selected={activeTab === tab.key}
                aria-controls={`content-panel-${tab.key}`}
                className={`pb-2 text-lg md:text-xl transition-colors duration-200 ${
                  activeTab === tab.key
                    ? 'text-cyan-400 border-b-2 border-cyan-400'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
                style={{ fontFamily: 'ChocoCooky', minHeight: '44px' }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab content */}
          {tabs.map((tab) => (
            <div
              key={tab.key}
              id={`content-panel-${tab.key}`}
              role="tabpanel"
              aria-labelledby={`content-tab-${tab.key}`}
              tabIndex={0}
              hidden={activeTab !== tab.key}
            >
              {renderTab(tab)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ContentHub;
