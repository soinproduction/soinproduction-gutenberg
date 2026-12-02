"use client";
import * as Popover from "@radix-ui/react-popover";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { clsx } from "clsx";
import { Checkbox } from "./checkbox.js";

type Option = { value: string; label: string; disabled?: boolean };
type Props = {
  options: Option[];
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  placeholder?: ReactNode;
  name?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
  density?: "site" | "admin";
  "aria-label"?: string;
  "aria-describedby"?: string;
};
const empty: string[] = [];
/** Multiple choices in one popover, using the same controls and tokens as Select. */
export function MultiSelect({ options, value, defaultValue = empty, onValueChange,
  placeholder, name, id, disabled, className, density = "site", ...props }: Props) {
  const [internal, setInternal] = useState(defaultValue);
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const labelId = useId();
  const selected = value ?? internal;
  useEffect(() => {
    const form = trigger?.form;
    const reset = () => { if (value === undefined) setInternal(defaultValue); };
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [trigger, value, defaultValue]);
  const change = (next: string[]) => { setInternal(next); onValueChange?.(next); };
  const text = options.filter(option => selected.includes(option.value)).map(option => option.label).join(", ");
  return <Popover.Root>
    <Popover.Trigger ref={setTrigger} id={id} disabled={disabled}
      className={clsx("site-select-trigger", "site-multiselect-trigger", className)}
      data-density={density} data-disabled={disabled ? "" : undefined}
      aria-label={props["aria-label"]} aria-describedby={props["aria-describedby"]}>
      <span>{text || placeholder}</span><ChevronDown className="site-select-chevron" aria-hidden="true" />
    </Popover.Trigger>
    {name && selected.map(item => <input key={item} type="hidden" name={name} value={item} disabled={disabled} />)}
    <Popover.Portal container={(density === "site" ? trigger?.ownerDocument.querySelector<HTMLElement>(".editor-styles-wrapper") : null) ?? trigger?.ownerDocument.body}>
      <Popover.Content className="site-select-menu site-multiselect-menu" data-density={density}
        align="start" sideOffset={6} collisionPadding={12} aria-labelledby={labelId}>
        <span className="site-multiselect-label" id={labelId}>{props["aria-label"] ?? placeholder}</span>
        {options.map(option => <label className="site-select-option site-multiselect-option" key={option.value}
          data-disabled={option.disabled ? "" : undefined} data-state={selected.includes(option.value) ? "checked" : "unchecked"}>
          <Checkbox disabled={option.disabled} checked={selected.includes(option.value)}
            onCheckedChange={checked => change(checked ? [...selected, option.value] : selected.filter(item => item !== option.value))} />
          <span>{option.label}</span>
        </label>)}
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>;
}
