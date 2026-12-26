/**
 * The appearance kept on this browser, applied before the first paint so the page never flashes
 * the wrong scheme. With nothing kept, `<html>` has no `data-theme` and the stylesheet follows the
 * system.
 */
export const APPEARANCE_BOOT =
  "try{var a=localStorage.getItem('hg.appearance');if(a==='light'||a==='dark')document.documentElement.dataset.theme=a}catch(e){}";
