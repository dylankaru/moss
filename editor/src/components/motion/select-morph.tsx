"use client";
// beui.dev/components/motion/select/morph

import { CheckIcon, CaretDownIcon } from "@phosphor-icons/react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import {
  MENU_ITEM_CLASS,
  MenuItemHighlight,
} from "@/components/motion/menu/menu-item-highlight";
import { SPRING_MORPH } from "@/lib/ease";
import { type DismissReason, useDismiss } from "@/lib/hooks/use-dismiss";
import { type ListboxRow, useListbox } from "@/lib/hooks/use-listbox";
import { useSound } from "@/lib/sound";
import { closeSound } from "@/lib/sounds/close";
import { openSound } from "@/lib/sounds/open";
import { selectSound } from "@/lib/sounds/select";
import { PresenceGate } from "@/lib/presence-gate";
import { cn } from "@/lib/utils";

const MORPH = SPRING_MORPH;
const MORPH_CLOSE = { type: "spring", duration: 0.35, bounce: 0 } as const;
const INSTANT = { duration: 0 } as const;
const ROW = "flex h-8 w-full items-center justify-between gap-2 px-3 text-sm";
const TRIGGER_RADIUS = 16;
const PANEL_RADIUS = 16;

const LIST: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.035, delayChildren: 0.08 } },
};
const ITEM: Variants = {
  hidden: { opacity: 0, y: -6, filter: "blur(3px)" },
  show: { opacity: 1, y: 0, filter: "blur(0px)" },
};

interface MorphContextValue {
  value: string | undefined;
  open: boolean;
  setOpen: (open: boolean, quiet?: boolean, instant?: boolean) => void;
  select: (value: string, instant?: boolean) => void;
  instant: boolean;
  register: (value: string, label: string, disabled: boolean) => void;
  unregister: (value: string) => void;
  labelFor: (value: string | undefined) => string | undefined;
  rows: ListboxRow[];
  close: (quiet?: boolean, instant?: boolean) => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  panelRef: RefObject<HTMLDivElement | null>;
  rect: DOMRect | null;
  placeholder: string;
  setPlaceholder: (p: string) => void;
  reduce: boolean;
  layoutId: string;
  triggerId: string;
  listId: string;
  headerId: string;
  disabled: boolean;
}

const MorphContext = createContext<MorphContextValue | null>(null);

interface ActiveOption {
  activeId: string | undefined;
  glide: boolean;
  setActive: (id: string) => void;
}
const ActiveOptionContext = createContext<ActiveOption>({
  activeId: undefined,
  glide: true,
  setActive: () => {},
});
const RegistrarContext = createContext(false);

function useMorphContext(component: string) {
  const ctx = useContext(MorphContext);
  if (!ctx) throw new Error(`${component} must be used within <MorphSelect>`);
  return ctx;
}

export interface MorphSelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  sound?: boolean;
  className?: string;
  children: ReactNode;
}

export function MorphSelect({
  value,
  defaultValue,
  onValueChange,
  disabled = false,
  sound = false,
  className,
  children,
}: MorphSelectProps) {
  const reduce = useReducedMotion() ?? false;
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [open, setOpenState] = useState(false);
  const [instant, setInstant] = useState(false);
  const [internal, setInternal] = useState(defaultValue);
  const playOpen = useSound(openSound, { enabled: sound });
  const playClose = useSound(closeSound, { enabled: sound });
  const playSelect = useSound(selectSound, { enabled: sound });

  const setOpen = useCallback(
    (next: boolean, quiet = false, now = false) => {
      if (next !== open) {
        if (!quiet) {
          if (next) playOpen();
          else playClose();
        }
        setInstant(now);
      }
      if (next && rootRef.current)
        setRect(rootRef.current.getBoundingClientRect());
      setOpenState(next);
    },
    [open, playOpen, playClose],
  );

  const [labels, setLabels] = useState<
    Map<string, { label: string; disabled: boolean; count: number }>
  >(new Map());
  const [placeholder, setPlaceholder] = useState("Select");

  const controlled = value !== undefined;
  const current = controlled ? value : internal;

  const close = useCallback(
    (quiet = false, now = false) => {
      const focused = document.activeElement;
      if (
        rootRef.current?.contains(focused) ||
        panelRef.current?.contains(focused)
      )
        restoreFocus.current = true;
      setOpen(false, quiet, now);
    },
    [setOpen],
  );

  useEffect(() => {
    if (open || !restoreFocus.current) return;
    restoreFocus.current = false;
    triggerRef.current?.focus();
  }, [open]);

  const select = useCallback(
    (next: string, now = false) => {
      playSelect();
      if (!controlled) setInternal(next);
      onValueChange?.(next);
      close(true, now);
    },
    [controlled, onValueChange, close, playSelect],
  );

  const register = useCallback(
    (v: string, label: string, disabled: boolean) => {
      setLabels((m) => {
        const next = new Map(m);
        next.set(v, { label, disabled, count: (m.get(v)?.count ?? 0) + 1 });
        return next;
      });
    },
    [],
  );
  const unregister = useCallback((v: string) => {
    setLabels((m) => {
      const entry = m.get(v);
      if (!entry) return m;
      const next = new Map(m);
      if (entry.count <= 1) next.delete(v);
      else next.set(v, { ...entry, count: entry.count - 1 });
      return next;
    });
  }, []);

  const dismiss = useCallback(
    (reason: DismissReason) =>
      reason === "escape" ? close(false, true) : setOpen(false),
    [close, setOpen],
  );
  useDismiss(open, dismiss, rootRef, {
    ignore: (t) => !!panelRef.current?.contains(t),
  });

  const rows = useMemo(
    () =>
      Array.from(labels, ([id, entry]) => ({
        id,
        label: entry.label,
        disabled: entry.disabled,
      })),
    [labels],
  );

  const ctx = useMemo<MorphContextValue>(
    () => ({
      value: current,
      open,
      setOpen,
      select,
      instant,
      register,
      unregister,
      labelFor: (v) => (v === undefined ? undefined : labels.get(v)?.label),
      rows,
      close,
      triggerRef,
      panelRef,
      rect,
      placeholder,
      setPlaceholder,
      reduce,
      layoutId: `${baseId}-surface`,
      triggerId: `${baseId}-trigger`,
      listId: `${baseId}-list`,
      headerId: `${baseId}-header`,
      disabled,
    }),
    [
      current,
      open,
      setOpen,
      select,
      instant,
      register,
      unregister,
      labels,
      rows,
      close,
      rect,
      placeholder,
      reduce,
      baseId,
      disabled,
    ],
  );

  return (
    <MorphContext.Provider value={ctx}>
      <div ref={rootRef} className={cn("relative", className)}>
        {children}
      </div>
    </MorphContext.Provider>
  );
}

export interface MorphSelectValueProps {
  placeholder?: string;
  className?: string;
}

export function MorphSelectValue({
  placeholder,
  className,
}: MorphSelectValueProps) {
  const ctx = useMorphContext("MorphSelectValue");
  useEffect(() => {
    if (placeholder) ctx.setPlaceholder(placeholder);
  }, [placeholder, ctx.setPlaceholder]);
  const label = ctx.labelFor(ctx.value);
  return (
    <span
      className={cn(
        label ? "text-foreground" : "text-muted-foreground",
        className,
      )}
    >
      {label ?? placeholder ?? "Select"}
    </span>
  );
}

export interface MorphSelectTriggerProps {
  className?: string;
  children: ReactNode;
}

export function MorphSelectTrigger({
  className,
  children,
}: MorphSelectTriggerProps) {
  const ctx = useMorphContext("MorphSelectTrigger");
  return (
    <>
      <div
        aria-hidden
        inert
        className={cn(ROW, "invisible rounded-full border border-border")}
      >
        {children}
        <CaretDownIcon className="h-4 w-4" />
      </div>

      <AnimatePresence initial={false} mode="popLayout">
        {!ctx.open ? (
          <motion.button
            key="trigger"
            ref={ctx.triggerRef}
            layoutId={ctx.layoutId}
            type="button"
            id={ctx.triggerId}
            disabled={ctx.disabled}
            aria-haspopup="listbox"
            aria-expanded={ctx.open}
            aria-controls={ctx.listId}
            onClick={(event) => ctx.setOpen(true, false, event.detail === 0)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                ctx.setOpen(true, false, true);
              }
            }}
            transition={ctx.reduce || ctx.instant ? INSTANT : MORPH_CLOSE}
            style={{ borderRadius: TRIGGER_RADIUS }}
            className={cn(
              ROW,
              "absolute inset-x-0 top-0 z-10 border border-border bg-background text-foreground outline-none transition-colors",
              "hover:border-(--color-border-strong) focus-visible:ring-2 focus-visible:ring-foreground/20",
              "disabled:pointer-events-none disabled:opacity-50",
              className,
            )}
          >
            <motion.span layout="position" className="min-w-0 truncate">
              {children}
            </motion.span>
            <motion.span layout="position" className="text-muted-foreground">
              <CaretDownIcon className="h-4 w-4" />
            </motion.span>
          </motion.button>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export interface MorphSelectContentProps {
  className?: string;
  children: ReactNode;
}

export function MorphSelectContent({
  className,
  children,
}: MorphSelectContentProps) {
  const ctx = useMorphContext("MorphSelectContent");
  const label = ctx.labelFor(ctx.value);
  const listRef = useRef<HTMLUListElement>(null);
  const { activeId, onKeyDown, moveTo } = useListbox({
    open: ctx.open,
    rows: ctx.rows,
    selected: ctx.value,
    list: listRef,
  });
  const [glide, setGlide] = useState(true);
  const active = useMemo<ActiveOption>(
    () => ({ activeId, glide, setActive: moveTo }),
    [activeId, glide, moveTo],
  );
  return (
    <>
      <RegistrarContext.Provider value={true}>
        <div hidden>{children}</div>
      </RegistrarContext.Provider>

      {createPortal(
        <motion.div
          ref={ctx.panelRef}
          layoutRoot
          className="ignore-click-outside/toolbar fixed z-50"
          style={{
            top: ctx.rect?.top,
            left: ctx.rect?.left,
            width: ctx.rect?.width,
          }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {ctx.open ? (
              <motion.div
                key="panel"
                layoutId={ctx.layoutId}
                transition={ctx.reduce || ctx.instant ? INSTANT : MORPH}
                style={{ borderRadius: PANEL_RADIUS }}
                className={cn(
                  "pointer-events-none absolute inset-x-0 top-0 z-30 overflow-hidden border border-border bg-background shadow-[0_8px_24px_-8px_rgb(0_0_0/0.16)]",
                  className,
                )}
              >
                <PresenceGate>
                  {({ gate }) => (
                    <div {...gate}>
                      <motion.button
                        type="button"
                        id={ctx.headerId}
                        layout="position"
                        aria-haspopup="listbox"
                        aria-expanded
                        aria-controls={ctx.listId}
                        onClick={(event) =>
                          ctx.close(false, event.detail === 0)
                        }
                        className={cn(ROW, "outline-none")}
                      >
                        <span
                          className={cn(
                            "min-w-0 truncate",
                            label ? "text-foreground" : "text-muted-foreground",
                          )}
                        >
                          {label ?? ctx.placeholder}
                        </span>
                        <motion.span
                          aria-hidden
                          animate={{ rotate: 180 }}
                          transition={
                            ctx.reduce || ctx.instant ? INSTANT : MORPH
                          }
                          className="text-muted-foreground"
                        >
                          <CaretDownIcon className="h-4 w-4" />
                        </motion.span>
                      </motion.button>

                      <div className="h-px bg-border" />

                      <ActiveOptionContext.Provider value={active}>
                        <motion.ul
                          ref={listRef}
                          id={ctx.listId}
                          role="listbox"
                          aria-labelledby={ctx.headerId}
                          initial="hidden"
                          animate="show"
                          variants={
                            ctx.reduce || ctx.instant ? undefined : LIST
                          }
                          onKeyDown={(event) => {
                            setGlide(false);
                            if (event.key === "Tab") {
                              event.preventDefault();
                              ctx.close(false, true);
                            } else onKeyDown(event);
                          }}
                          onPointerMove={(event) => {
                            if (event.pointerType !== "touch") setGlide(true);
                          }}
                          className="max-h-[50vh] overflow-y-auto p-2"
                        >
                          {children}
                        </motion.ul>
                      </ActiveOptionContext.Provider>
                    </div>
                  )}
                </PresenceGate>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </motion.div>,
        document.body,
      )}
    </>
  );
}

export interface MorphSelectItemProps {
  value: string;
  label?: string;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

export function MorphSelectItem({
  value,
  label: labelProp,
  disabled = false,
  className,
  children,
}: MorphSelectItemProps) {
  const ctx = useMorphContext("MorphSelectItem");
  const { activeId, glide, setActive } = useContext(ActiveOptionContext);
  const registrarOnly = useContext(RegistrarContext);
  const selected = ctx.value === value;
  const active = activeId === value;
  const label = labelProp ?? (typeof children === "string" ? children : value);

  useLayoutEffect(() => {
    ctx.register(value, label, disabled);
    return () => ctx.unregister(value);
  }, [ctx.register, ctx.unregister, value, label, disabled]);

  if (registrarOnly) return null;

  return (
    <motion.li
      role="none"
      variants={ctx.reduce || ctx.instant ? undefined : ITEM}
    >
      <button
        type="button"
        role="option"
        aria-selected={selected}
        disabled={disabled}
        tabIndex={active ? 0 : -1}
        data-listbox-id={value}
        onPointerMove={(event) => {
          if (event.pointerType !== "touch" && !disabled && !active)
            setActive(value);
        }}
        onClick={(event) => ctx.select(value, event.detail === 0)}
        className={cn(
          MENU_ITEM_CLASS,
          "justify-between gap-2 text-foreground",
          "disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
      >
        {active && !disabled ? (
          <MenuItemHighlight
            layoutId={`${ctx.listId}-highlight`}
            reduce={ctx.reduce}
            instant={!glide}
          />
        ) : null}
        <span className="flex min-w-0 flex-1 items-center gap-2">
          {children}
        </span>
        {selected ? (
          <CheckIcon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
        ) : null}
      </button>
    </motion.li>
  );
}
