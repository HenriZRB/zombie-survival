import { units } from './hud.js';
export const CSS = units(`
:root{color-scheme:dark;--ink:#E8E4D8;--bg:#1E1F1C;--pane:rgba(30,31,28,.86);--soft:rgba(30,31,28,.55);--line:rgba(232,228,216,.20);--mark:#B08D57;--sat:env(safe-area-inset-top,0px);--sar:env(safe-area-inset-right,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px)}
*{box-sizing:border-box;margin:0;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none}
html,body{height:100%;overflow:hidden;overscroll-behavior:none;background:var(--bg);touch-action:none;position:fixed;inset:0;width:100%}
body{font:500 17px/1.3 "Avenir Next Condensed","Bahnschrift","Roboto Condensed","Arial Narrow","Helvetica Neue",sans-serif;font-stretch:condensed;color:var(--ink);-webkit-user-select:none;user-select:none}
#jeu{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;overflow:hidden;touch-action:none}
#jeu canvas.vue{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;touch-action:manipulation}
button:focus-visible,input:focus-visible,textarea:focus-visible{outline:2px solid var(--mark);outline-offset:2px}
[hidden]{display:none!important}
.voile{position:absolute;inset:0;z-index:4;background:linear-gradient(90deg,rgba(22,23,20,.90),rgba(22,23,20,.62));display:grid;align-items:center;justify-items:center;padding:calc(var(--sat) + 12px) calc(var(--sar) + 18px) calc(var(--sab) + 12px) calc(var(--sal) + 18px)}
.pane{background:rgba(30,31,28,.94);border-radius:14px;box-shadow:0 18px 60px rgba(0,0,0,.42);width:min(460px,100%);max-height:100%;display:flex;flex-direction:column;overflow:hidden}
.pane h1{font-size:22px;font-weight:700;padding:8px 8px 6px 22px;display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:56px}
.pane.large{width:min(860px,100%);background:none;box-shadow:none;border-radius:0}.pane.large h1{display:none}
.pz{display:grid;grid-template-columns:minmax(190px,.72fr) minmax(0,1.28fr);gap:8px 34px;min-height:0;max-height:100%;overflow:hidden}
.pz nav{display:flex;flex-direction:column;min-height:0}.pz .ti{font-size:30px;font-weight:700;line-height:1;padding:4px 0 14px 18px}.pz .ti small{font-size:14px;font-weight:600;opacity:.55;margin-left:10px}
.pz nav button{display:flex;align-items:center;min-height:56px;padding:0 18px;border-radius:9px;font-size:19px;font-weight:600;text-align:left}.pz nav button.fort{background:var(--ink);color:#1E1F1C;font-weight:700}.pz nav .duo2{display:grid;grid-template-columns:1fr 1fr}.pz nav button svg{width:24px;height:24px;margin-right:10px;flex:none}
.pz .regl{background:rgba(30,31,28,.80);border-radius:14px;padding:4px 20px;min-height:0}
.lig{display:grid;grid-template-columns:minmax(112px,.62fr) minmax(0,1.38fr);align-items:center;gap:14px;min-height:60px;border-bottom:1px solid rgba(232,228,216,.10)}.lig:last-child{border-bottom:0}.lig>span{font-size:17px;font-weight:600;line-height:1.1}.lig small{display:block;font-size:13px;font-weight:500;opacity:.62;margin-top:3px}
.scroll{overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;overscroll-behavior:contain;min-height:0}
.scroll.x{overflow-x:auto;overflow-y:hidden;touch-action:pan-x;scrollbar-width:none}.scroll.x::-webkit-scrollbar{display:none}
@media(hover:hover){.pz nav button:not(.fort):hover,.puce:hover,.lieux button:hover{background:rgba(232,228,216,.09)}}
.pz nav button:not(.fort):active{background:rgba(232,228,216,.16)}
.rang{padding:10px 18px 12px;border-bottom:1px solid var(--line);display:grid;gap:8px}
.rang>span{display:flex;justify-content:space-between;gap:10px}.rang small{opacity:.72;font-size:15px}
.seg{border-radius:9px;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:rgba(232,228,216,.08);padding:3px;gap:2px}
.seg button{min-height:44px;padding:4px 6px;border-radius:7px;font-size:15.5px;font-weight:600;line-height:1.05;opacity:.82;position:relative}.seg button::after{content:"";position:absolute;inset:-6px 0}.seg button[aria-pressed=true]{background:var(--ink);color:#1E1F1C;opacity:1}
input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:56px;background:transparent;margin:-10px 0;touch-action:pan-y}
input[type=range]::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:rgba(232,228,216,.22)}input[type=range]::-moz-range-track{height:4px;border-radius:2px;background:rgba(232,228,216,.22)}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-11px;border-radius:50%;background:var(--ink);border:0}input[type=range]::-moz-range-thumb{width:26px;height:26px;border-radius:50%;background:var(--ink);border:0}
textarea{width:100%;height:132px;resize:none;background:rgba(0,0,0,.35);color:var(--ink);border:1px solid var(--line);padding:12px;font-size:16px;line-height:1.35;font-family:inherit;border-radius:9px;-webkit-user-select:text;user-select:text;word-break:break-all;touch-action:pan-y}
.corps{padding:14px 18px;display:grid;gap:12px}.duo{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.b{min-height:56px;padding:0 18px;border-radius:9px;background:rgba(232,228,216,.11);font-size:17px;font-weight:600}.b:active{background:rgba(232,228,216,.24)}.b.fort,.b.or{background:var(--ink);color:#1E1F1C;font-weight:700}.b.x{min-width:56px;padding:0;display:grid;place-items:center;background:none}.b.x:active{background:rgba(232,228,216,.16)}.b svg{width:24px;height:24px}
.note{font-size:16px;line-height:1.35;opacity:.86}
.test{position:absolute;z-index:3;border-radius:12px;top:calc(var(--sat) + 10px);right:calc(var(--sar) + 128u);width:min(318px,calc(100% - 20px));max-height:calc(100% - var(--sat) - var(--sab) - 20px);background:rgba(30,31,28,.90);pointer-events:auto;display:flex;flex-direction:column;overflow:hidden}
.test dl{display:grid;grid-template-columns:auto 1fr;gap:2px 14px;padding:10px 14px;font-variant-numeric:tabular-nums}.test dd{margin:0;text-align:right}.test dt{opacity:.75}
.test header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding-left:14px;font-size:19px}.test header button{width:56px;height:56px;display:grid;place-items:center}.test header svg{width:22px;height:22px}
.lieux{border-top:1px solid var(--line)}.lieux h2{font-size:15px;font-weight:500;opacity:.72;padding:10px 14px 4px}.lieux button{display:block;width:100%;min-height:56px;text-align:left;padding:0 14px;border-bottom:1px solid var(--line)}
.gal{position:absolute;inset:0;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between}
.gal .haut{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:calc(var(--sat) + 8px) calc(var(--sar) + 10px) 0 calc(var(--sal) + 10px)}.gal .haut p{background:rgba(30,31,28,.62);border-radius:9px;padding:8px 14px;font-size:19px;font-weight:600;min-height:44px}.gal .haut small{display:block;font-size:14px;font-weight:500;opacity:.70}
.gal .bas{background:rgba(30,31,28,.86);pointer-events:auto;padding:0 calc(var(--sar) + 10px) calc(var(--sab) + 4px) calc(var(--sal) + 10px)}.gal button{pointer-events:auto}.gal .b.x{background:rgba(30,31,28,.66);border-radius:50%;min-width:50px;min-height:50px}
.puces{display:flex;gap:6px;padding:5px 0;white-space:nowrap}.puce{border-radius:9px;font-weight:600;font-size:16px;flex:none;min-height:46px;min-width:46px;padding:0 14px;background:rgba(232,228,216,.09);position:relative}.puce::after{content:"";position:absolute;inset:-5px -3px}.puce[aria-pressed=true]{background:var(--ink);color:#1E1F1C}
.gal .heure{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:center;font-variant-numeric:tabular-nums}
.charge{position:absolute;inset:0;z-index:8;background:var(--bg);transition:opacity .5s}.charge.fin{opacity:0;pointer-events:none}.charge svg{position:absolute;inset:0;width:100%;height:100%}
.charge .tl{position:absolute;left:calc(var(--sal) + 6%);bottom:calc(var(--sab) + 11%);width:min(360px,60%)}.charge b{display:block;font-size:clamp(30px,10vh,56px);font-weight:700;line-height:.96;letter-spacing:-.005em;color:var(--ink);text-shadow:0 2px 22px rgba(0,0,0,.45)}.charge b i{font-style:normal;margin-left:.22em}
.charge .barre{height:3px;margin-top:22px;background:rgba(232,228,216,.22);border-radius:2px;overflow:hidden}.charge .barre i{display:block;height:100%;width:0;background:var(--ink)}.charge p{font-size:15px;font-weight:600;margin-top:10px;opacity:.82}
.tourne{position:absolute;inset:0;z-index:9;background:rgba(22,23,20,.94);display:grid;place-content:center;justify-items:center;gap:14px;text-align:center;padding:30px}.tourne svg{width:92px;height:92px;color:var(--ink)}.tourne b{font-size:23px;font-weight:700}.tourne p{opacity:.8;max-width:260px}.tourne .b{margin-top:12px;padding:0 26px}
.puces2{display:flex;flex-wrap:wrap;gap:6px}.puces2 .puce{min-height:46px}
.noir{position:absolute;inset:0;z-index:7;background:#141513;opacity:0;pointer-events:none;transition:opacity .22s}.noir.on{opacity:1}
@media(max-height:430px){.pane{width:min(640px,100%)}.pz .ti{font-size:25px;padding:2px 0 8px 18px}.pz nav button{min-height:48px;font-size:18px}.lig{min-height:58px}.puces{padding:4px 0}}
@media(orientation:portrait){.pz{grid-template-columns:1fr;overflow-y:auto}.pane.large{max-height:100%;overflow:hidden}}
@media(max-height:560px) and (orientation:landscape){.gal{flex-direction:row}.gal .haut{flex:1;min-width:0;pointer-events:none}.gal .haut button{position:absolute;left:calc(var(--sal) + 10px);bottom:calc(var(--sab) + 10px)}.gal .bas{width:min(48%,400px);height:100%;overflow-y:auto;padding-top:calc(var(--sat) + 6px);touch-action:pan-y}.gal .bas .scroll.x{overflow:visible;touch-action:pan-y}.puces{flex-wrap:wrap}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
`);
