import {mountWordPress} from '../adapters/wordpress/runtime.js';
import {getModules} from '../generated/registry.js';
import {BlockList} from './rendering/block-list.js';
import {SiteShell} from './modals/shell.js';
mountWordPress({getModules,BlockList,SiteShell});
