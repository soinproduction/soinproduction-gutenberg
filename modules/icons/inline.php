<?php
namespace SpIcons;
defined('ABSPATH') || exit;
/** Hydrate trusted catalogue assets after sanitizing content, including native text blocks. */
function inline_icons(string $html, ?array $icons = null): string {
    if (!str_contains($html, 'site-inline-icon') || !class_exists('WP_HTML_Tag_Processor')) return $html;
    $library = array_column($icons ?? catalogue(), 'svg', 'value');
    $tags = new \WP_HTML_Tag_Processor($html);
    while ($tags->next_tag(['class_name' => 'site-inline-icon'])) {
        $icon = $tags->get_attribute('data-icon');
        if (!is_string($icon) || !isset($library[$icon])) { $tags->set_attribute('style', 'display:none'); continue; }
        $mask = 'url("data:image/svg+xml,'.rawurlencode($library[$icon]).'")';
        $style = 'mask-image:'.$mask.';-webkit-mask-image:'.$mask;
        $color = $tags->get_attribute('data-icon-color');
        if (is_string($color)) {
            if (preg_match('/^#[a-f0-9]{3,8}$/iD', $color)) $style .= ';color:'.$color;
            elseif (preg_match('/^[a-z][a-z0-9-]*$/D', $color)) $style .= ';color:var(--wp--preset--color--'.$color.')';
        }
        $tags->set_attribute('style', $style);
        $tags->set_attribute('aria-hidden', 'true');
    }
    return $tags->get_updated_html();
}
add_filter('render_block', __NAMESPACE__.'\\inline_icons', 20);
