<?php
namespace SiteTheme;
defined('ABSPATH') || exit;

/** An explicit host preference changes admin/login/editor locale, leaving the public site alone. */
add_filter('determine_locale', static function ($locale) {
    $preferred = kit_config()['adminUi']['locale'] ?? null;
    if (!is_string($preferred) || $preferred === '') return $locale;
    $admin = is_admin() || ($GLOBALS['pagenow'] ?? '') === 'wp-login.php'
        || ($_GET['_locale'] ?? '') === 'user';
    return $admin ? $preferred : $locale;
});
