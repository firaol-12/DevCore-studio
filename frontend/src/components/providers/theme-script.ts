// Runs before first paint. Constant string with no interpolated input, so
// dangerouslySetInnerHTML below is safe. Keep in sync with ThemeProvider.
export const THEME_SCRIPT =
  '(function(){try{var d=document.documentElement,t=null;try{t=localStorage.getItem("devcore-theme")}catch(e){}' +
  'if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";' +
  'd.dataset.theme=t;d.style.colorScheme=t}catch(e){}})()';
