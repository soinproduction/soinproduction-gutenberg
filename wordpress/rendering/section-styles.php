<?php
namespace SiteTheme;
defined('ABSPATH') || exit;

/** Build-time manifest; never parse authored CSS during a request. */
function section_style_manifest(): array {
    static $manifest;
    if ($manifest === null) {
        $file = get_template_directory() . '/build/wordpress/section-styles.json';
        $manifest = is_readable($file) ? (json_decode(file_get_contents($file), true)['sections'] ?? []) : [];
    }
    return $manifest;
}

/** Both raw Gutenberg blocks and normalized layout blocks are supported. */
function section_style_names(array $blocks, array &$references = []): array {
    $names = [];
    foreach ($blocks as $block) {
        $name = $block['blockName'] ?? $block['name'] ?? '';
        if ($name) $names[$name] = true;
        if ($name === 'core/block' && !empty($block['attrs']['ref'])) {
            $ref = (int) $block['attrs']['ref'];
            if (!isset($references[$ref])) {
                $references[$ref] = true;
                $post = get_post($ref);
                if ($post) $names += section_style_names(parse_blocks($post->post_content), $references);
            }
        }
        $names += section_style_names($block['innerBlocks'] ?? [], $references);
    }
    return $names;
}

function enqueue_section_styles(): void {
    $manifest = section_style_manifest();
    if (!$manifest) return;
    $references = [];
    $site = wordpress_site();
    $names = section_style_names(array_merge($site['header'] ?? [], $site['footer'] ?? []), $references);
    global $wp_query;
    foreach ($wp_query->posts ?? [] as $post) {
        if ($post instanceof \WP_Post) $names += section_style_names(parse_blocks($post->post_content), $references);
    }
    foreach (array_intersect_key($manifest, $names) as $name => $asset) {
        $file = $asset['file'] ?? '';
        if (!preg_match('/^[a-z0-9-]+\.css$/D', $file)) continue;
        $path = get_template_directory() . '/build/wordpress/sections/' . $file;
        if (is_readable($path)) wp_enqueue_style('site-section-' . substr(hash('sha256', $name), 0, 12), get_template_directory_uri() . '/build/wordpress/assets.php/sections/' . $file, [], null);
    }
}
