import * as React from 'react';
import { createPortal } from 'react-dom';

import { insertDate } from '@platejs/date';
import { KEYS } from 'platejs';
import {
  type PlateEditor,
  createPlatePlugin,
  useEditorRef,
  useEditorVersion,
} from 'platejs/react';

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const OFFSETS: Record<string, number> = {
  tdy: 0,
  today: 0,
  tmr: 1,
  tomorrow: 1,
  dat: 2,
};

const HINTS = ['today', 'tmr', 'fri', 'fri-mon', 'ddmmyy', 'dat'];

function turnInputIntoDate(word: string, from = new Date()): Date | null {
  const key = word.toLowerCase();

  if (Object.hasOwn(OFFSETS, key)) {
    const date = new Date();
    date.setDate(date.getDate() + OFFSETS[key]);
    return date;
  }

  const day = DAYS.indexOf(key);
  if (day !== -1) {
    const date = new Date(from);
    date.setDate(date.getDate() + ((day - date.getDay() + 7) % 7));
    return date;
  }

  const match = /^(\d{2})(\d{2})(\d{2})$/.exec(key); // ddmmyy
  if (!match) return null;

  const [, dd, mm, yy] = match.map(Number);
  const exact = new Date(2000 + yy, mm - 1, dd);
  return exact.getDate() === dd && exact.getMonth() === mm - 1 ? exact : null;
}

const format = (date: Date) => date.toLocaleDateString('en-CA');

function parseShortcut(input: string): string[] | null {
  const [first, second, extra] = input.split('-');
  if (extra !== undefined) return null;

  const start = turnInputIntoDate(first);
  if (!start) return null;
  if (second === undefined) return [format(start)];

  const end = turnInputIntoDate(second, start);
  if (!end || format(end) < format(start)) return null;

  return [format(start), format(end)];
}

function textBeforeCursor(editor: PlateEditor) {
  const block = editor.api.block();
  const cursor = editor.selection?.anchor;

  if (!block || !cursor || editor.api.isExpanded()) return null;
  if (block[0].listStyleType !== KEYS.listTodo) return null;

  const start = editor.api.start(block[1])!;
  return editor.api.string(editor.api.range(start, cursor)!);
}

function DateHint() {
  'use no memo';
  const editor = useEditorRef();
  useEditorVersion();
  const ref = React.useRef<HTMLSpanElement>(null);
  const [index, setIndex] = React.useState(0);
  const [dismissed, setDismissed] = React.useState(false);

  const cursor = editor.selection?.anchor;
  const atSign = /(?:^|\s)@$/.test(textBeforeCursor(editor) ?? '');
  const show = atSign && !dismissed;

  React.useEffect(() => {
    if (!atSign) setDismissed(false);
  }, [atSign]);

  React.useEffect(() => {
    if (!show) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopPropagation();
      setDismissed(true);
    };

    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [show]);

  React.useEffect(() => {
    if (!show) return;
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % HINTS.length),
      2400
    );
    return () => {
      clearInterval(timer);
      setIndex(0);
    };
  }, [show]);

  React.useLayoutEffect(() => {
    if (!show || !cursor || cursor.offset === 0) return;
    let frame = 0;

    const place = () => {
      const span = ref.current;
      const at = { path: cursor.path, offset: cursor.offset - 1 };
      const range = editor.api.toDOMRange({ anchor: at, focus: cursor });
      const rect = range?.getBoundingClientRect();

      if (span && rect?.height) {
        Object.assign(span.style, {
          font: window.getComputedStyle(range!.startContainer.parentElement!)
            .font,
          top: `${rect.top}px`,
          left: `${rect.right}px`,
          lineHeight: `${rect.height}px`,
          visibility: 'visible',
        });
      }
      frame = requestAnimationFrame(place);
    };

    place();
    return () => cancelAnimationFrame(frame);
  });

  if (!show) return null;

  return createPortal(
    <span
      ref={ref}
      className="pointer-events-none invisible fixed z-40 text-muted-foreground/60"
    >
      {HINTS[index]}
    </span>,
    document.body
  );
}

const DateShortcutPlugin = createPlatePlugin({
  key: 'dateShortcut',
  render: { afterEditable: DateHint },
}).overrideEditor(({ editor, tf: { insertText } }) => ({
  transforms: {
    insertText(text, options) {
      if (text === ' ') {
        const match = /(?:^|\s)@([\w-]+)$/.exec(textBeforeCursor(editor) ?? '');
        const dates = match && parseShortcut(match[1]);

        if (match && dates) {
          const [start, end] = dates;

          editor.tf.delete({
            distance: match[1].length + 1,
            reverse: true,
            unit: 'character',
          });

          if (!end) {
            insertDate(editor, { date: start, select: true });
          } else {
            const chip = (date: string, range: 'from' | 'to') => ({
              type: editor.getType(KEYS.date),
              date,
              range,
              children: [{ text: '' }],
            });

            editor.tf.insertNodes(
              [
                chip(start, 'from'),
                { text: ' ' },
                chip(end, 'to'),
                { text: ' ' },
              ],
              { select: true }
            );
          }
          return;
        }
      }

      insertText(text, options);
    },
  },
}));

export const DateShortcutKit = [DateShortcutPlugin];