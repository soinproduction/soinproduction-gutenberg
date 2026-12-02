import test from 'node:test';
import assert from 'node:assert/strict';
import postcss from 'postcss';
import remDimensions from '../../tooling/rem-css.cjs';

test('generated CSS converts dimensions but preserves asset URLs and media thresholds',async()=>{
 const css=(await postcss([remDimensions()]).process('@media(min-width:768px){.box{width:160px;border:1px solid;transform:translateX(-32px);background:url("/image-160px.svg")}}',{from:undefined})).css;
 assert.match(css,/min-width:48rem/);
 assert.match(css,/width:16rem/);
 assert.match(css,/border:0\.1rem/);
 assert.match(css,/translateX\(-3\.2rem\)/);
 assert.match(css,/image-160px\.svg/);
});
