import { insertDate } from '@platejs/date';
import { KEYS } from 'platejs';
import { createPlatePlugin } from 'platejs/react';

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const OFFSETS: Record<string, number> = {
  tdy: 0,
  today: 0,
  tmr: 1,
  tomorrow: 1,
  dat: 2,
};

function turnInputIntoDate(word: string): Date | null {
  const date = new Date();
  const key = word.toLowerCase();

  if (Object.hasOwn(OFFSETS, key)) {
    date.setDate(date.getDate() + OFFSETS[key]);
    return date;
  }

  const day = DAYS.indexOf(key);
  if (day !== -1) {
    date.setDate(date.getDate() + ((day - date.getDay() + 7) % 7));
    return date;
  }

  const match = /^(\d{2})(\d{2})(\d{2})$/.exec(key); // ddmmyy
  if (!match) return null;

  const [dd, mm, yy] = match.map(Number);
  const exact = new Date(2000 + yy, mm - 1, dd);
  return exact.getDate() === dd && exact.getMonth() === mm - 1 ? exact : null;
}

const DateShortcutPlugin = createPlatePlugin({
  key: 'dateShortcut',
}).overrideEditor(({ editor, tf: { insertText } }) => ({
  transforms: {
    insertText(text, options) {
      const block = editor.api.block();
      const cursor = editor.selection?.anchor;

      if (
        text === ' ' &&
        block &&
        cursor &&
        !editor.api.isExpanded() &&
        block[0].listStyleType === KEYS.listTodo
      ) {
        const start = editor.api.start(block[1])!;
        const before = editor.api.string(editor.api.range(start, cursor)!);
        const match = /(?:^|\s)@(\w+)$/.exec(before);
        const date = match && turnInputIntoDate(match[1]);

        if (match && date) {
          editor.tf.delete({
            distance: match[1].length + 1,
            reverse: true,
            unit: 'character',
          });
          insertDate(editor, {
            date: date.toLocaleDateString('en-CA'), // Plate formats YYYY-MM-DD
            select: true,
          });
          return;
        }
      }

      insertText(text, options);
    },
  },
}));

export const DateShortcutKit = [DateShortcutPlugin];