function c(r,{preserveNewlines:e=!1}={}){var n;if(r==null)return"";const t=String(r);if(!t.trim())return"";if(!(/<[a-z][\s\S]*>/i.test(t)||/&[a-z#0-9]+;/i.test(t)))return e?t.trim():t.replace(/\s+/g," ").trim();if(typeof window<"u"&&typeof DOMParser<"u"){const s=e?t.replace(/<\/(p|div|h[1-6]|li|tr|section|article)>/gi,`
`).replace(/<br\s*\/?>/gi,`
`):t.replace(/<\/(p|div|h[1-6]|li|tr|section|article)>/gi," ").replace(/<br\s*\/?>/gi," "),i=((n=new DOMParser().parseFromString(s,"text/html").body)==null?void 0:n.textContent)||"";return e?i.replace(/[ \t]+\n/g,`
`).replace(/\n{3,}/g,`

`).trim():i.replace(/\s+/g," ").trim()}return t.replace(/<[^>]+>/g," ").replace(/&nbsp;/gi," ").replace(/\s+/g," ").trim()}function o(r,e=100){const t=c(r,{preserveNewlines:!1});return!t||t.length<=e?t:t.slice(0,e).trimEnd()+"..."}export{o as a,c as s};
