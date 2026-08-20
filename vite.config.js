import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Сборка одного самодостаточного HTML-файла.
 *
 * `vite-plugin-singlefile` встраивает JS и CSS прямо в dist/index.html,
 * а `inlineDynamicImports` дополнительно «схлопывает» динамический импорт
 * gifenc — иначе рядом появился бы отдельный chunk и файл перестал бы
 * работать при открытии по file://.
 *
 * Результат: dist/index.html можно открыть двойным кликом, положить на любой
 * хостинг или отправить одним файлом — интернет не нужен.
 */
export default defineConfig(({ mode }) => {
  // Pages-сборка не очищает docs/: там также лежит документация проекта.
  const pages = mode === 'pages';
  return {
  // GitHub Pages публикует проект не из корня домена, а из /math_edu/.
  // Локальная single-file сборка по-прежнему использует относительные пути.
  base: pages ? '/math_edu/' : './',
  plugins: [viteSingleFile({ removeViteModuleLoader: true })],
  build: {
    target: 'es2020',
    // Помощник предзагрузки модулей не нужен: файл один и грузить нечего.
    // Заодно из бандла исчезает import.meta.url — он мешает открытию по file://.
    modulePreload: false,
    outDir: pages ? 'docs' : 'dist',
    emptyOutDir: !pages,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000, // встраивать любые ассеты как data-URI
    chunkSizeWarningLimit: 4096,
    reportCompressedSize: false,
    rollupOptions: {
      output: { inlineDynamicImports: true },
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  };
});
