'use client';
import {Field} from '../../../../core/fields/render';
/** Record editing surface. Public testimonial layouts consume the verified review collection. */
export function Component(){return <article className="mx-auto max-w-3xl space-y-6 p-8">
  <h2><Field name="author"/></h2><blockquote><Field name="text"/></blockquote>
  <p><Field name="category"/></p>
</article>;}
