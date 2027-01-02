"use client";

import * as React from "react";

import { ChatTextIcon } from "@phosphor-icons/react";
import { useEditorRef } from "platejs/react";

import { commentPlugin } from "@/components/editor/plugins/comment-kit";

import { ToolbarButton } from "./toolbar";

export function CommentToolbarButton() {
  const editor = useEditorRef();

  return (
    <ToolbarButton
      onClick={() => {
        editor.getTransforms(commentPlugin).comment.setDraft();
      }}
      data-plate-prevent-overlay
      tooltip="Comment"
    >
      <ChatTextIcon />
    </ToolbarButton>
  );
}
