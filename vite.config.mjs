export default {
  build: {
    rollupOptions: {
      onwarn(w, warn) {
        if (
          w.code === "MODULE_LEVEL_DIRECTIVE" &&
          w.message.includes("use client")
        )
          return;
        warn(w);
      },
    },
  },
};
