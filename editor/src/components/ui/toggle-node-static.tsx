import * as React from "react";

import type { SlateElementProps } from "platejs/static";
import { SlateElement } from "platejs/static";
import { CaretRightIcon } from "@phosphor-icons/react";

export function ToggleElementStatic(props: SlateElementProps) {
  return (
    <SlateElement {...props} className="pl-6">
      <div
        className="-left-0.5 absolute top-0 size-6 cursor-pointer select-none items-center justify-center rounded-md p-px text-muted-foreground transition-colors hover:bg-accent [&_svg]:size-4"
        contentEditable={false}
      >
        <CaretRightIcon
          strokeWidth={2}
          className="rotate-0 transition-transform duration-75"
        />
      </div>
      {props.children}
    </SlateElement>
  );
}
