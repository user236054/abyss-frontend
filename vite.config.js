import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // Permet d'écouter sur toutes les adresses réseau
    allowedHosts: true, // Autorise les tunnels externes comme trycloudflare.com
  },
});