<?php
namespace SiteTheme;
defined('ABSPATH') || exit;
require_once __DIR__ . '/project-autoload.php';
autoload_project_files(get_template_directory() . '/inc');
require_once dirname(__DIR__) . '/bootstrap.php';
require_once __DIR__ . '/layouts.php';
