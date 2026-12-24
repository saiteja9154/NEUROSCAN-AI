import {defineConfig} from 'vite';
export default defineConfig({
 server:{host:'127.0.0.1',port:5173,strictPort:true,proxy:{'/api':'http://127.0.0.1:8000'}},
 build:{rollupOptions:{output:{manualChunks(id){
  if(!id.includes('node_modules'))return;
  if(/node_modules\/(recharts|d3-|victory-vendor)/.test(id))return 'vendor-charts';
  if(/node_modules\/(motion|framer-motion)/.test(id))return 'vendor-motion';
  if(/node_modules\/(react|react-dom|scheduler)\//.test(id))return 'vendor-react';
  if(id.includes('node_modules/lucide-react/'))return 'vendor-icons';
 }}}}
});
