import {MoveHorizontal} from 'lucide-react';
import type {CSSProperties} from 'react';
import {buttonWidth} from '../ui/button-width.js';

/** Width presets show their proportions; the native slider updates the canvas immediately. */
export function ButtonWidthControl({value, onChange}: {value: unknown; onChange: (width: number | undefined) => void}) {
  const width = buttonWidth(value);
  const label = width === undefined ? 'Auto' : `${width}%`;
  return <fieldset className="site-button-width-control">
    <legend>Button width</legend>
    <div className="site-button-width-presets" role="group" aria-label="Width presets">
      {[undefined,25,50,75,100].map(preset=><button key={preset ?? 'auto'} type="button"
        aria-label={preset === undefined ? 'Automatic width' : `${preset}% width`}
        aria-pressed={width === preset} title={preset === undefined ? 'Fit the button text' : `${preset}% of the button group`}
        onClick={()=>onChange(preset)}>
        <span className="site-button-width-sample" aria-hidden="true">
          {preset === undefined ? <MoveHorizontal size={16} strokeWidth={1.5} /> : <span style={{width:`${preset}%`}} />}
        </span>
        <span>{preset === undefined ? 'Auto' : `${preset}%`}</span>
      </button>)}
    </div>
    <div className="site-button-width-range">
      <input type="range" min={0} max={100} step={1} value={width ?? 0} aria-label="Button width"
        aria-valuetext={label} style={{'--site-button-width-progress':`${width ?? 0}%`} as CSSProperties}
        onChange={event=>onChange(buttonWidth(event.currentTarget.value))} />
      <output>{label}</output>
    </div>
  </fieldset>;
}
