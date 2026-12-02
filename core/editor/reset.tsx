import type { ReactNode } from 'react';
declare const wp: any;
/** One quiet reset affordance for all Kit settings; the label describes the reset target. */
export function ResetButton({ onClick, disabled = false, label = 'Reset to default' }: { onClick: () => void; disabled?: boolean; label?: string }) {
  return <wp.components.Button type="button" variant="link" className="site-setting-reset" disabled={disabled} aria-label={label} onClick={onClick}>Reset</wp.components.Button>;
}
export function SettingLabel({ children, onReset, resetDisabled, resetLabel }: { children: ReactNode; onReset?: () => void; resetDisabled?: boolean; resetLabel?: string }) {
  return <span className="site-setting-label"><span>{children}</span>{onReset && <ResetButton onClick={onReset} disabled={resetDisabled} label={resetLabel} />}</span>;
}
