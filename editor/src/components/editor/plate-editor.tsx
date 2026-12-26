'use client';

import * as React from 'react';

import { normalizeStaticValue } from 'platejs';
import { Plate, usePlateEditor } from 'platejs/react';

import { EditorKit } from '@/components/editor/editor-kit';
import { SettingsDialog } from '@/components/editor/settings-dialog';
import { Editor, EditorContainer } from '@/components/ui/editor';

export function PlateEditor() {
  const editor = usePlateEditor({
    plugins: EditorKit,
    value,
  });

  return (
    <Plate editor={editor}>
      <EditorContainer>
        <Editor variant="demo" />
      </EditorContainer>

      <SettingsDialog />
    </Plate>
  );
}

const value = normalizeStaticValue([
  {
    children: [{ text: 'welcome to moss' }],
    type: 'h1',
  },
  {
    children: [
      { text: "This is how you game."}
    ], 
    type: 'p'
  },
  {
    children: [
      { text: "Glad your here! moss' web interface is built using "},
      { children: [{ text: 'SlateJS' }], type: 'a', url: 'https://slatejs.org' },
      { text: ' in ' },
      { children: [{ text: 'React' }], type: 'a', url: 'https://reactjs.org' }
    ], 
    type: 'p'
  },
  {
    children: [
      { text: "Nothing really else to say, since it does a whole lot of nothing."},
    ], 
    type: 'p'
  },
  {
    children: [
      { text: "Star my "},
      { children: [{ text: 'repo' }], type: 'a', url: 'https://github.com/dylankaru/moss/' },
      { text: " pls 🥺" }
    ], 
    type: 'p'
  },
  {
    children: [
      { text: "okay Bye" }
    ], 
    type: 'h2'
  }
]);