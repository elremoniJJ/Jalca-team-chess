/** Colours and shapes that make ordinary talk text and buttons look right inside a comic bubble. */
export const COMIC_SKIN_CSS = `
.comic-skin{color:#241a12;font-family:"Comic Neue","Comic Sans MS","Chalkboard SE","Marker Felt","Trebuchet MS",sans-serif;font-weight:600}
.comic-skin [class*="text-white"],.comic-skin [class*="text-amber"]{color:#3a2a1a!important}
.comic-skin [class*="text-white/"]{opacity:.8}
.comic-skin button:not(.comic-choice){border:2px solid #241a12!important;background:rgba(36,26,18,.07)!important;color:#241a12!important;border-radius:14px!important}
.comic-skin button:not(.comic-choice):hover{background:rgba(36,26,18,.16)!important}
.comic-skin button:disabled{opacity:.45}
.comic-skin .comic-choice{display:block;width:100%;text-align:left;font:inherit;font-size:15px;line-height:1.3;color:#241a12;background:rgba(255,255,255,.75);border:2px solid #241a12;border-radius:18px;padding:9px 14px;margin-top:6px;cursor:pointer}
.comic-skin .comic-choice:first-of-type{margin-top:0}
.comic-skin .comic-choice:hover,.comic-skin .comic-choice:active{background:#ffffff;box-shadow:2px 3px 0 rgba(36,26,18,.45)}
.comic-skin details{border-color:rgba(36,26,18,.5)!important}
`;
export function ComicSkinStyle() {
  return <style>{COMIC_SKIN_CSS}</style>;
}

