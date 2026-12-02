<?php
namespace SiteTheme;
defined('ABSPATH') || exit;

/** Load project-owned PHP files from inc subdirectories, in a stable order. */
function autoload_project_files(string $root): void {
    $files = [];
    foreach (glob($root . '/*', GLOB_ONLYDIR) ?: [] as $directory) {
        $iterator = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($directory, \FilesystemIterator::SKIP_DOTS));
        foreach ($iterator as $file) {
            if ($file->isFile() && !$file->isLink() && $file->getExtension() === 'php') $files[] = $file->getPathname();
        }
    }
    sort($files, SORT_STRING);
    foreach ($files as $file) require_once $file;
}
