<?php
namespace SiteTheme\Rendering;
defined('ABSPATH') || exit;

function layout_part(string $part, array $site): string {
    $output = '';
    foreach ($site[$part] ?? [] as $block) {
        $definition = definition($block['name'] ?? '');
        if (!$definition) continue;
        $output .= nodes($definition['template'], [
            'data' => $block['attrs']['data'] ?? [],
            'blocks' => $block['innerBlocks'] ?? [],
            'site' => $site,
            'record' => \SiteTheme\current_record_context(),
        ]);
    }
    return $output;
}
