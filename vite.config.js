import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';
import path from 'path';

export default defineConfig({
	plugins: [
		react(),
		visualizer({
			open: false,
		}),
	],
	server: {
		port: 5173,
		open: true,
		proxy: {
			'/api': {
				// Match the admin server's IPv4 bind; "localhost" can resolve to ::1
				target: 'http://127.0.0.1:3001',
				changeOrigin: true,
				secure: false,
			},
		},
	},
	resolve: {
		alias: {
			'@': path.resolve(__dirname, './src'),
		},
		extensions: ['.js', '.jsx', '.json']
	},
	build: {
		outDir: 'dist',
		rollupOptions: {
			output: {
				manualChunks: {
					vendor: ['react', 'react-dom'],
					motion: ['framer-motion'],
				},
			},
		},
	},
});
