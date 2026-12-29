const postcssImport = require("postcss-import");
const tailwindcss = require("tailwindcss");
const autoprefixer = require("autoprefixer");

const orderKey = Symbol("pblogTailwindDirectives");

// postcss-import 要求 @import 位于所有语句之前，而这里需要保持
// Tailwind 指令在最终 CSS 中排在最前、模块样式按顺序排在其后。
// 先临时移出 @tailwind，让 postcss-import 正常展开 @import，再放回顶部。
function deferTailwindDirectives() {
  return {
    postcssPlugin: "pblog-defer-tailwind-directives",
    Once(root) {
      const deferred = [];
      root.walkAtRules("tailwind", (rule) => {
        deferred.push(rule.clone());
        rule.remove();
      });
      root[orderKey] = deferred;
    },
  };
}

function restoreTailwindDirectives() {
  return {
    postcssPlugin: "pblog-restore-tailwind-directives",
    Once(root) {
      const deferred = root[orderKey];
      if (!deferred || deferred.length === 0) return;
      root.prepend(...deferred);
      delete root[orderKey];
    },
  };
}

module.exports = {
  plugins: [
    deferTailwindDirectives(),
    postcssImport(),
    restoreTailwindDirectives(),
    tailwindcss(),
    autoprefixer(),
  ],
};
