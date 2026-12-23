/**
 * "Lite mode" is decided once, before first paint, by the inline script in the root layout
 * (phones, held either way, ≤4 CPU cores, ≤4 GB RAM, Data Saver, or reduced motion). It adds `lite` (and
 * `save-data`) classes to <html>; CSS and these hooks read them so heavy effects switch off.
 *
 * There, and on every touch screen, it also takes away the browser's view transitions. React starts one on any
 * change of sides (the back button too), and photographing two whole pages froze phones for a second and left
 * holes in the picture. SideCurtain does the job instead.
 */
export const LITE_SCRIPT = `(function(){try{var n=navigator,c=n.connection||{},m=window.matchMedia,d=document.documentElement;
var lite=m('(max-width: 767px), (pointer: coarse) and (max-height: 500px)').matches||(n.hardwareConcurrency&&n.hardwareConcurrency<=4)||(n.deviceMemory&&n.deviceMemory<=4)||c.saveData||m('(prefers-reduced-motion: reduce)').matches;
if(lite)d.classList.add('lite');if(lite||m('(pointer: coarse)').matches)document.startViewTransition=undefined;if(c.saveData)d.classList.add('save-data');}catch(e){}})();`;

