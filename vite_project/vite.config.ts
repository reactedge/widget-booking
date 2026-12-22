import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import pkg from './package.json'
import { manifestPlugin } from './manifestPlugin'

const widgetName = 'booking';
export default defineConfig(({ isSsrBuild }) => isSsrBuild ? {
  publicDir: false,
  plugins: [react()],
  build: {
    outDir: 'dist-ssr',
    rollupOptions: { input: { render: 'src/bootstrap/ssr/render.tsx', ssr: 'api/ssr.tsx' } },
  },
} : {
  plugins: [
    react(),
    manifestPlugin({ widgetName }),
  ],
  define: {
    'process.env': {}
  },
  build: {
    outDir: "../www",
    cssCodeSplit: true,
    emptyOutDir: false,
    lib: {
      name: 'BookingWidget',
      entry: "src/widget.ts",
      fileName: () => `widget-${widgetName}@${pkg.version}.iife.js`,
      formats: ["iife"],
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        assetFileNames: `widget-${widgetName}.[ext]`,
      },
    },
    minify: true,
    sourcemap: false
  }
})