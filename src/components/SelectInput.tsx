import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useDropdownPlacement } from "../hooks/useDropdownPlacement";
import { useDismissible } from "../hooks/useDismissible";
import { AppIcon } from "./AppIcon";

type Props = { label: string; value: string; options: readonly string[]; placeholder?: string; onChange: (value: string) => void };

export function SelectInput({ label, value, options, placeholder, onChange }: Props) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const { anchorRef, dropdownStyle } = useDropdownPlacement(open, options.length, true);
  useDismissible(open, () => setOpen(false), `[data-select-id="${id}"]`);
  useEffect(() => {
    const list = listRef.current;
    const option = list?.children[active] as HTMLElement | undefined;
    if (open && list && option) {
      if (option.offsetTop < list.scrollTop) list.scrollTop = option.offsetTop;
      else if (option.offsetTop + option.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = option.offsetTop + option.offsetHeight - list.clientHeight;
    }
  }, [active, open]);

  function show() {
    setActive(Math.max(0, options.indexOf(value)));
    setOpen(true);
  }
  function choose(option: string) {
    onChange(option);
    setOpen(false);
    triggerRef.current?.focus();
  }

  return <div ref={anchorRef} data-select-id={id} className="select-input" onBlur={(event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <label id={`${id}-label`} htmlFor={`${id}-trigger`} className="select-input-label">{label}</label>
    <button ref={triggerRef} id={`${id}-trigger`} type="button" className="select-input-trigger"
      role="combobox" aria-labelledby={`${id}-label`} aria-expanded={open} aria-controls={open ? `${id}-list` : undefined}
      aria-activedescendant={open ? `${id}-option-${active}` : undefined}
      onClick={() => open ? setOpen(false) : show()}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault(); event.stopPropagation();
          if (!open) show();
          else setActive((index) => (index + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
        } else if (open && (event.key === "Home" || event.key === "End")) {
          event.preventDefault(); setActive(event.key === "Home" ? 0 : options.length - 1);
        } else if (open && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault(); event.stopPropagation(); choose(options[active]);
        } else if (open && event.key === "Escape") {
          event.preventDefault(); event.stopPropagation(); setOpen(false);
        }
      }}>
      <span>{value || placeholder}</span><AppIcon name="chevronDown" />
    </button>
    {open ? createPortal(<div ref={listRef} data-select-id={id} id={`${id}-list`} role="listbox" aria-labelledby={`${id}-label`} className="menu-pop autocomplete-options" style={dropdownStyle}
      onMouseDown={(event) => event.preventDefault()}>
      {options.map((option, index) => <button key={option} id={`${id}-option-${index}`} type="button" role="option"
        aria-selected={option === value} data-active={index === active} tabIndex={-1}
        onMouseEnter={() => setActive(index)} onClick={() => choose(option)}>{option}</button>)}
    </div>, document.body) : null}
  </div>;
}
