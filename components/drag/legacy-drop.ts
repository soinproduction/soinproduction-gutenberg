/** Hidden legacy element types are excluded by Gutenberg's inserter-based drop validation.
 * Keep their saved names/data intact, and use native move actions only for those types.
 * Current elements, files, the inserter and unrelated blocks keep Gutenberg's normal path.
 */
export function legacyColumnDrop(clientId: string, aliases: string[], data: any) {
  const legacy = new Set(aliases);
  const resolve = (event: any, dropping = false) => {
    const store = data.select('core/block-editor');
    let ids: string[] = store.getDraggedBlockClientIds();
    if (dropping) {
      try {
        const transfer = JSON.parse(event.dataTransfer?.getData('wp-blocks') || '{}');
        if (transfer.type !== 'block') return;
        ids = transfer.srcClientIds;
      } catch { return; }
    }
    if (!Array.isArray(ids) || !ids.length || !ids.some(id => legacy.has(store.getBlockName(id)))) return;
    const source = store.getBlockRootClientId(ids[0]);
    if (!store.canMoveBlocks(ids) || ids.some(id => store.getBlockRootClientId(id) !== source || !store.canInsertBlockType(store.getBlockName(id), clientId))) return;
    if ([clientId, ...store.getBlockParents(clientId)].some(id => ids.includes(id))) return;
    const order: string[] = store.getBlockOrder(clientId);
    const column = event.currentTarget as HTMLElement;
    let index = order.length;
    for (let i = 0; i < order.length; i++) {
      if (ids.includes(order[i])) continue;
      const node = column.ownerDocument.getElementById('block-' + order[i]);
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      if (event.clientY < rect.top + rect.height / 2) { index = i; break; }
    }
    return { ids, source, index, order };
  };
  return {
    onDragOverCapture(event: any) {
      const drop = resolve(event);
      if (!drop) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
      data.dispatch('core/block-editor').showInsertionPoint(clientId, drop.index);
    },
    onDropCapture(event: any) {
      const drop = resolve(event, true);
      if (!drop) return;
      event.preventDefault();
      const { ids, source, index, order } = drop;
      const destination = source === clientId ? index - order.slice(0, index).filter(id => ids.includes(id)).length : index;
      const actions = data.dispatch('core/block-editor');
      actions.moveBlocksToPosition(ids, source, clientId, destination);
      actions.hideInsertionPoint();
      actions.stopDraggingBlocks();
    },
  };
}
