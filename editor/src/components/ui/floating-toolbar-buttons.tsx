"use client";

import { CodeIcon, TextStrikethroughIcon } from "@phosphor-icons/react";
import { KEYS } from "platejs";
import { useEditorReadOnly } from "platejs/react";

import { CommentToolbarButton } from "./comment-toolbar-button";
import { InlineEquationToolbarButton } from "./equation-toolbar-button";
import { LinkToolbarButton } from "./link-toolbar-button";
import { MarkToolbarButton } from "./mark-toolbar-button";
import { MoreToolbarButton } from "./more-toolbar-button";
import { SuggestionToolbarButton } from "./suggestion-toolbar-button";
import { ToolbarGroup } from "./toolbar";
import { TurnIntoToolbarButton } from "./turn-into-toolbar-button";
import { AlignToolbarButton } from "./align-toolbar-button";
import {
  OutdentToolbarButton,
  IndentToolbarButton,
} from "./indent-toolbar-button";
import { LineHeightToolbarButton } from "./line-height-toolbar-button";
import { Separator } from "./separator";
import {
  TextBIcon,
  TextItalicIcon,
  TextUnderlineIcon,
} from "@phosphor-icons/react";

export function FloatingToolbarButtons() {
  const readOnly = useEditorReadOnly();

  return (
    <>
      {!readOnly && (
        <>
          <ToolbarGroup>
            <TurnIntoToolbarButton />

            <MarkToolbarButton
              nodeType={KEYS.bold}
              tooltip="Bold (⌘+B)"
              className="mx-[2.5px] ml-[5px]"
            >
              <TextBIcon strokeWidth={2} />
            </MarkToolbarButton>

            <MarkToolbarButton
              nodeType={KEYS.italic}
              tooltip="Italic (⌘+I)"
              className="mx-[2.5px]"
            >
              <TextItalicIcon strokeWidth={2} />
            </MarkToolbarButton>

            <MarkToolbarButton
              nodeType={KEYS.underline}
              tooltip="Underline (⌘+U)"
              className="mx-[2.5px]"
            >
              <TextUnderlineIcon strokeWidth={2} />
            </MarkToolbarButton>

            <MarkToolbarButton
              nodeType={KEYS.strikethrough}
              tooltip="Strikethrough (⌘+⇧+M)"
              className="mx-[2.5px]"
            >
              <TextStrikethroughIcon />
            </MarkToolbarButton>

            <MarkToolbarButton
              nodeType={KEYS.code}
              tooltip="Code (⌘+E)"
              className="mx-[2.5px]"
            >
              <CodeIcon />
            </MarkToolbarButton>

            <InlineEquationToolbarButton className="mx-[2.5px]" />

            <LinkToolbarButton className="mx-[2.5px]" />
          </ToolbarGroup>
        </>
      )}

      <Separator orientation="vertical" className="mr-[20px]" />

      <ToolbarGroup>
        <AlignToolbarButton />
        <Spacer />
        <LineHeightToolbarButton />{" "}
        {/* fix rendering bug where draggable is misaligned with line height */}
        {/* indent buttons are annoying since u have to shift the cursor to repeat, might leave them as just
            keyboard shortcuts (tab / shift + tab) or change floating toolbar tracking behaviour */}
        <OutdentToolbarButton className="mx-[2.5px]" />
        <IndentToolbarButton className="mx-[2.5px]" />
      </ToolbarGroup>

      <Separator orientation="vertical" className="mr-[20px]" />

      <ToolbarGroup>
        <CommentToolbarButton />
        <Spacer />
        <SuggestionToolbarButton />

        {!readOnly && <MoreToolbarButton />}
      </ToolbarGroup>
    </>
  );
}

const Spacer = () => <div className="mx-[2.5px]" />;
