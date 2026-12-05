# Toc

Use `<Toc name="contents" levels={[2, 3]} />` inside a Section or its Cols. The field stores only its editable title. Links come from the section’s semantic Heading tags; visual heading classes do not change inclusion. The existing native field/editor controls style the title. Use titleClassName, listClassName and linkClassName for the project’s design. An empty public outline is hidden; the editor explains how to add headings.

Heading → Anchor is optional. With a TOC, the editor assigns an independent stable anchor once a nonempty heading appears, repairs copied duplicate anchors, and keeps the anchor when text or order changes. Each change preserves the native block/repeater field scope and remains an ordinary unsaved editor change until the user saves. No API save is triggered. Multiple TOCs in a section share the same targets. Outside a TOC, existing Heading output remains unchanged unless an anchor is explicitly set.

SSR uses saved anchors and current native Drag/Cols order, so a published outline exists without JavaScript. Runtime observes additions, text, tags and order in the same section, excluding nested site sections and editor UI. Imported headings without anchors receive collision-safe progressive targets; saving through the editor persists Kit heading anchors. Native headings with saved anchors are also supported. Keyboard links use native fragment navigation and focus the target, with no smooth-scroll animation or scroll spy. All observers and editor callbacks are cleaned up.

Keep content and the TOC in one section. Page-wide aggregation is deliberately not part of this component.
