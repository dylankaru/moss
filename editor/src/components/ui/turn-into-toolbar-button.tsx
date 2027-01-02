"use client";

import type { TElement } from "platejs";

import {
  CodeIcon,
  TextHOneIcon,
  TextHTwoIcon,
  TextHThreeIcon,
  TextHFourIcon,
  TextHFiveIcon,
  TextHSixIcon,
  ListNumbersIcon,
  ParagraphIcon,
  QuotesIcon,
} from "@phosphor-icons/react";

import { KEYS } from "platejs";
import { useEditorRef, useSelectionFragmentProp } from "platejs/react";

import { getBlockType, setBlockType } from "@/components/editor/transforms";
import {
  MorphSelect,
  MorphSelectContent,
  MorphSelectItem,
  MorphSelectTrigger,
  MorphSelectValue,
} from "@/components/motion/select-morph";
import {
  CaretRightIcon,
  ColumnsIcon,
  FileCodeIcon,
  ListIcon,
  StopCircleIcon,
} from "@phosphor-icons/react";

export const turnIntoItems = [
  {
    icon: <ParagraphIcon />,
    keywords: ["paragraph"],
    label: "Text",
    value: KEYS.p,
  },
  {
    icon: <TextHOneIcon />,
    keywords: ["title", "h1"],
    label: "Heading 1",
    value: "h1",
  },
  {
    icon: <TextHTwoIcon />,
    keywords: ["subtitle", "h2"],
    label: "Heading 2",
    value: "h2",
  },
  {
    icon: <TextHThreeIcon />,
    keywords: ["subtitle", "h3"],
    label: "Heading 3",
    value: "h3",
  },
  {
    icon: <TextHFourIcon />,
    keywords: ["subtitle", "h4"],
    label: "Heading 4",
    value: "h4",
  },
  {
    icon: <TextHFiveIcon />,
    keywords: ["subtitle", "h5"],
    label: "Heading 5",
    value: "h5",
  },
  {
    icon: <TextHSixIcon />,
    keywords: ["subtitle", "h6"],
    label: "Heading 6",
    value: "h6",
  },
  {
    icon: <ListIcon strokeWidth={2} />,
    keywords: ["unordered", "ul", "-"],
    label: "Bulleted list",
    value: KEYS.ul,
  },
  {
    icon: <ListNumbersIcon />,
    keywords: ["ordered", "ol", "1"],
    label: "Numbered list",
    value: KEYS.ol,
  },
  {
    icon: <StopCircleIcon strokeWidth={2} />,
    keywords: ["checklist", "task", "checkbox", "[]"],
    label: "To-do list",
    value: KEYS.listTodo,
  },
  {
    icon: <CaretRightIcon strokeWidth={2} />,
    keywords: ["collapsible", "expandable"],
    label: "Toggle list",
    value: KEYS.toggle,
  },
  {
    icon: <FileCodeIcon strokeWidth={2} />,
    keywords: ["```"],
    label: "Code",
    value: KEYS.codeBlock,
  },
  {
    icon: <CodeIcon />,
    keywords: [
      "code-drawing",
      "diagram",
      "plantuml",
      "graphviz",
      "flowchart",
      "mermaid",
    ],
    label: "Code Drawing",
    value: KEYS.codeDrawing,
  },
  {
    icon: <QuotesIcon />,
    keywords: ["citation", "blockquote", ">"],
    label: "Quote",
    value: KEYS.blockquote,
  },
  {
    icon: <ColumnsIcon strokeWidth={2} />,
    label: "3 columns",
    value: "action_three_columns",
  },
];

export function TurnIntoToolbarButton() {
  const editor = useEditorRef();
  const value = useSelectionFragmentProp({
    defaultValue: KEYS.p,
    getProp: (node) => getBlockType(node as TElement),
  });

  return (
    <MorphSelect
      className="w-[180px]"
      value={value ?? KEYS.p}
      onValueChange={(type) => {
        setBlockType(editor, type);
        // wait, so focus goes back to the editor last
        setTimeout(() => editor.tf.focus());
      }}
    >
      <MorphSelectTrigger>
        <MorphSelectValue />
      </MorphSelectTrigger>
      <MorphSelectContent>
        {turnIntoItems.map((item) => (
          <MorphSelectItem
            key={item.value}
            value={item.value}
            label={item.label}
          >
            <span className="[&_svg]:size-4">{item.icon}</span>
            {item.label}
          </MorphSelectItem>
        ))}
      </MorphSelectContent>
    </MorphSelect>
  );
}
