"use client";

import { useEffect } from "react";
import { createPlatePlugin } from "platejs/react";

const DisableContextMenu = () => {
  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    window.addEventListener("contextmenu", handleContextMenu, true); // right-click
    return () =>
      window.removeEventListener("contextmenu", handleContextMenu, true);
  }, []);

  return null;
};

export const FixedToolbarKit = [
  createPlatePlugin({
    key: "fixed-toolbar",
    render: {
      beforeEditable: () => <DisableContextMenu />,
    },
  }),
];
