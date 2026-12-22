export interface RGB {
  r: number;
  g: number;
  b: number;
}

export const COLOR_STORAGE_KEY = "custom-primary-color";
export const THEME_STORAGE_KEY = "theme";
export const FALLBACK_PRIMARY_RGB: RGB = { r: 255, g: 105, b: 180 };

export function hexToRgb(hex: string): RGB {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { ...FALLBACK_PRIMARY_RGB };
}

export function parseEnvColor(envColor: string | undefined): RGB {
  if (!envColor) return { ...FALLBACK_PRIMARY_RGB };
  return hexToRgb(envColor);
}

export function rgbToHex(rgb: RGB): string {
  return (
    "#" +
    [rgb.r, rgb.g, rgb.b].map((x) => x.toString(16).padStart(2, "0")).join("")
  );
}

/**
 * Pure color computation. Must stay fully self-contained (helpers nested
 * inside) so its source can be embedded into the blocking inline script in
 * app/layout.tsx via Function.prototype.toString() to prevent theme FOUC.
 */
export function computeThemeVars(
  primaryRgb: RGB,
  isDark: boolean
): Record<string, string> {
  function clampLightness(rgb: RGB, factor: number): RGB {
    return {
      r: Math.min(255, Math.max(0, Math.round(rgb.r * factor))),
      g: Math.min(255, Math.max(0, Math.round(rgb.g * factor))),
      b: Math.min(255, Math.max(0, Math.round(rgb.b * factor))),
    };
  }
  function toHex(rgb: RGB): string {
    return (
      "#" +
      [rgb.r, rgb.g, rgb.b]
        .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, "0"))
        .join("")
    );
  }
  function mixWhite(rgb: RGB, ratio: number): RGB {
    return {
      r: Math.round(rgb.r * (1 - ratio) + 255 * ratio),
      g: Math.round(rgb.g * (1 - ratio) + 255 * ratio),
      b: Math.round(rgb.b * (1 - ratio) + 255 * ratio),
    };
  }
  function mixBlack(rgb: RGB, ratio: number): RGB {
    return {
      r: Math.round(rgb.r * (1 - ratio)),
      g: Math.round(rgb.g * (1 - ratio)),
      b: Math.round(rgb.b * (1 - ratio)),
    };
  }
  function rgba(rgb: RGB, alpha: number): string {
    return `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${alpha})`;
  }
  function midpoint(a: RGB, b: RGB): RGB {
    return {
      r: Math.round((a.r + b.r) / 2),
      g: Math.round((a.g + b.g) / 2),
      b: Math.round((a.b + b.b) / 2),
    };
  }
  // 始终基于亮色渐变计算，暗色模式下也保持浅色卡片底
  const lightGradientMid = midpoint(mixWhite(primaryRgb, 0.75), { r: 255, g: 251, b: 250 });

  if (isDark) {
    const lightPrimary = clampLightness(primaryRgb, 1.1);
    const secondary = mixBlack(lightPrimary, 0.85);
    const background = { r: 26, g: 26, b: 26 };
    const text = { r: 224, g: 224, b: 224 };
    const gradientStart = mixBlack(lightPrimary, 0.8);
    const gradientEnd = { r: 38, g: 39, b: 43 };
    return {
      "--primary": toHex(lightPrimary),
      "--secondary": toHex(secondary),
      "--dark": toHex(primaryRgb),
      "--background": toHex(background),
      "--text": toHex(text),
      "--gradient-start": toHex(gradientStart),
      "--gradient-end": toHex(gradientEnd),
      "--light-gradient-mid": toHex(lightGradientMid),
      "--header-bg": rgba(background, 0.85),
      "--mobile-menu-bg": rgba(background, 0.95),
      "--card-border": rgba(lightPrimary, 0.1),
      "--code-copy-border": rgba(lightPrimary, 0.3),
      "--table-border": rgba(lightPrimary, 0.2),
    };
  }

  const primary = primaryRgb;
  const dark = clampLightness(primary, 0.85);
  const secondary = mixWhite(primary, 0.88);
  const background = mixWhite(primary, 0.97);
  const text = { r: 74, g: 74, b: 74 };
  const gradientStart = mixWhite(primary, 0.75);
  const gradientEnd = { r: 255, g: 251, b: 250 };
  return {
    "--primary": toHex(primary),
    "--secondary": toHex(secondary),
    "--dark": toHex(dark),
    "--background": toHex(background),
    "--text": toHex(text),
    "--gradient-start": toHex(gradientStart),
    "--gradient-end": toHex(gradientEnd),
    "--light-gradient-mid": toHex(lightGradientMid),
    "--header-bg": rgba(background, 0.8),
    "--mobile-menu-bg": rgba(background, 0.9),
    "--card-border": rgba(primary, 0.1),
    "--code-copy-border": rgba(primary, 0.3),
    "--table-border": rgba(primary, 0.2),
  };
}

/**
 * Builds a synchronous inline script that restores theme + primary color
 * before the browser's first paint, avoiding the default pink FOUC.
 */
export function buildThemeInitScript(envColor: string | undefined): string {
  const env = JSON.stringify(envColor || "");
  return `(function(){try{
var compute=${computeThemeVars.toString()};
var root=document.documentElement;
var storage=window.localStorage;
var savedTheme=storage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});
var isDark=savedTheme?savedTheme==="dark":window.matchMedia("(prefers-color-scheme: dark)").matches;
if(isDark)root.classList.add("dark");
var rgb=null;
try{var raw=storage.getItem(${JSON.stringify(COLOR_STORAGE_KEY)});if(raw)rgb=JSON.parse(raw);}catch(e){}
if(!rgb||typeof rgb.r!=="number"||typeof rgb.g!=="number"||typeof rgb.b!=="number"){
  var env=${env};
  var m=/^#?([a-f\\d]{2})([a-f\\d]{2})([a-f\\d]{2})$/i.exec(env);
  rgb=m?{r:parseInt(m[1],16),g:parseInt(m[2],16),b:parseInt(m[3],16)}:{r:255,g:105,b:180};
}
var vars=compute({r:rgb.r,g:rgb.g,b:rgb.b},isDark);
for(var k in vars)root.style.setProperty(k,vars[k]);
var style=document.createElement("style");
style.id="theme-gradient";
style.textContent="body{background:linear-gradient(180deg,"+vars["--gradient-start"]+" 0%,"+vars["--gradient-end"]+" 80%) !important;}";
document.head.appendChild(style);
}catch(e){}})();`;
}
