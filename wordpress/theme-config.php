<?php
namespace SiteTheme;
defined('ABSPATH') || exit;
function theme_config(): array {
    static $theme;
    if ($theme !== null) return $theme;
    $file = function_exists('get_theme_file_path') ? get_theme_file_path('theme.json') : dirname(__DIR__, 3) . '/theme.json';
    return $theme = is_readable($file) ? json_decode((string) file_get_contents($file), true, 512, JSON_THROW_ON_ERROR) : [];
}
function kit_config(): array { return theme_config()['kit'] ?? []; }
