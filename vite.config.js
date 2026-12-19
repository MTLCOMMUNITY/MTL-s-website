import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        programs: resolve(__dirname, 'programs.html'),
        courses: resolve(__dirname, 'courses.html'),
        courseDetail: resolve(__dirname, 'course-detail.html'),
        programDetail: resolve(__dirname, 'program-detail.html'),
        about: resolve(__dirname, 'about.html'),
        contact: resolve(__dirname, 'contact.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        terms: resolve(__dirname, 'terms.html'),
        scholarship: resolve(__dirname, 'scholarship.html'),
      },
    },
  },
});
