"use client";

import * as React from "react";

import type { TElement } from "platejs";

import { KEYS } from "platejs";
import {
  useMarkToolbarButton,
  useMarkToolbarButtonState,
  useSelectionFragmentProp,
} from "platejs/react";

import { getBlockType } from "@/components/editor/transforms";

import { ToolbarButton } from "./toolbar";

const HEADINGS = ["h1", "h2", "h3", "h4", "h5", "h6"];

export function MarkToolbarButton({
  clear,
  nodeType,
  ...props
}: React.ComponentProps<typeof ToolbarButton> & {
  nodeType: string;
  clear?: string[] | string;
}) {
  const state = useMarkToolbarButtonState({ clear, nodeType });
  const { props: buttonProps } = useMarkToolbarButton(state);

  const blockType = useSelectionFragmentProp({
    defaultValue: KEYS.p,
    getProp: (node) => getBlockType(node as TElement),
  });

  const lockedBold =
    nodeType === KEYS.bold && HEADINGS.includes(blockType ?? "");

  return (
    <ToolbarButton
      {...props}
      {...buttonProps}
      {...(lockedBold && { pressed: true, disabled: true })}
    />
  );
}
