import {createPageProxy} from '../routing/page-proxy.js';
import assets from '../../generated/public-assets.json';
export const proxy=createPageProxy({assets:assets.files,wordpressUrl:()=>process.env.WORDPRESS_URL});
