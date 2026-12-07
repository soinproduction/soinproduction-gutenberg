import {buttonWidth} from '../ui/button-width.js';
declare const wp: any;
/** Native preset and range controls keep the stored percentage/Auto contract. */
export function ButtonWidthControl({value, onChange}: {value: unknown; onChange: (width: number | undefined) => void}) {
  const width = buttonWidth(value);
  const change = (next: number | undefined) => onChange(buttonWidth(next));
  return <div className="site-button-width-control">
    <wp.components.__experimentalToggleGroupControl label="Button width" isBlock value={width ?? 0} onChange={change}
      __next40pxDefaultSize __nextHasNoMarginBottom>
      {[0,25,50,75,100].map(preset=><wp.components.__experimentalToggleGroupControlOption key={preset}
        value={preset} label={preset ? `${preset}%` : 'Auto'} />)}
    </wp.components.__experimentalToggleGroupControl>
    <wp.components.RangeControl label="Button width" hideLabelFromVision min={0} max={100} step={1} value={width ?? 0}
      onChange={change} allowReset resetFallbackValue={0} renderTooltipContent={(next:number)=>next ? `${next}%` : 'Auto'}
      __next40pxDefaultSize __nextHasNoMarginBottom />
  </div>;
}
