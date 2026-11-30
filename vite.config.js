import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // v228 (Доп. 554): версия сборки для журнала сбоев (lib/fault-log.js) — первые 7 знаков коммита, который собирает Vercel
  define: { __SA_COMMIT__: JSON.stringify(String(process.env.VERCEL_GIT_COMMIT_SHA || "").slice(0, 7)) },
  build: {
    rollupOptions: {
      output: {
        // Разделяем сборку на отдельные кэшируемые чанки.
        // Логика приложения при этом не меняется — это чисто сборочная оптимизация:
        //  • content-data — все уроки и диалоги (большой, но меняется редко)
        //  • vendor       — react/react-dom (практически не меняется)
        // Благодаря этому обновление кода приложения не заставляет браузер
        // перекачивать ~800 КБ контента и сам React заново.
        manualChunks(id) {
          // Ленивые данные — отдельными чанками, чтобы они не склеивались
          // со стартовым контентом и грузились только по dynamic import:
          // Доп. 132: уроки каждой роли — свой чанк, грузится только когда роль нужна.
          // modules.js (реестр) и modules-index.js (лёгкий индекс) остаются в основном бандле.
          const role = id.match(/data\/modules-([a-z_]+)\.js/);
          if (role && role[1] !== "index") return "content-" + role[1];
          if (id.includes("data/dialogues.js")) return "content-dialogues";
          if (id.includes("node_modules/react")) return "vendor";
        },
      },
    },
  },
});
