"use client";

import { upsertLink } from "@platejs/link";
import { KEYS, type TLinkElement, type TRange } from "platejs";
import {
  createPlatePlugin,
  useEditorRef,
  usePluginOption,
} from "platejs/react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// holds the paste while the user decides
const BasePasteLinkPlugin = createPlatePlugin({
  key: "pasteLink",
  options: {
    pending: null as null | { url: string; currentUrl: string; at: TRange },
  },
});

function ReplaceLinkDialog() {
  const editor = useEditorRef();
  const pending = usePluginOption(BasePasteLinkPlugin, "pending");
  const close = () => editor.setOption(BasePasteLinkPlugin, "pending", null);
  const currentUrl = pending?.currentUrl;

  return (
    <AlertDialog open={!!pending} onOpenChange={(open) => !open && close()}>
      <AlertDialogContent
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          editor.tf.focus();
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>Replace existing link?</AlertDialogTitle>
          <AlertDialogDescription className="break-all">
            The selected text is currently hyperlinked to a page at{" "}
            <a
              className="text-blue-500"
              href={currentUrl}
              target="_blank"
              rel="noreferrer"
            >
              {getDomain(currentUrl)}
            </a>{" "}
            and will be changed to navigate to: <br />
            <a
              className="text-blue-500"
              href={pending?.url}
              target="_blank"
              rel="noreferrer"
            >
              {pending?.url}
            </a>
            <br /> <br />
            You can always undo this by using{" "}
            <span className="rounded-md bg-zinc-400/55 px-1">⌘+Z</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Keep current</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              if (!pending) return;
              editor.tf.select(pending.at);
              upsertLink(editor, { url: pending.url });
            }}
          >
            Replace
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

const PasteLinkPlugin = BasePasteLinkPlugin.overrideEditor(
  ({ editor, setOption, tf: { insertData } }) => ({
    transforms: {
      insertData(data) {
        const text = data.getData("text/plain").trim();
        const isUrl = /^https?:\/\/\S+$/i.test(text);

        if (!isUrl || !editor.api.isExpanded()) {
          insertData(data);
          return;
        }

        const entry = editor.api.node<TLinkElement>({
          match: { type: editor.getType(KEYS.link) },
        });

        if (entry) {
          setOption("pending", {
            url: text,
            currentUrl: entry[0].url,
            at: editor.selection!,
          });
        } else {
          upsertLink(editor, { url: text });
        }
      },
    },
  }),
).extend({
  render: { afterEditable: ReplaceLinkDialog },
});

export const PasteLinkKit = [PasteLinkPlugin];

function getDomain(url = "") {
  try {
    return new URL(url).hostname.replace(/^www\./, "") || url;
  } catch {
    return url;
  }
}
