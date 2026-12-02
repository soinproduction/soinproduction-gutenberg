import path from 'node:path';
export default {plugins:{[path.resolve(process.cwd(),'kit/tooling/breakpoints.cjs')]:{},'@tailwindcss/postcss':{},[path.resolve(process.cwd(),'kit/tooling/rem-css.cjs')]:{}}};
