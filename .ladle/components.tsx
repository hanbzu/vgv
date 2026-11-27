import "../src/index.css";
import type { GlobalProvider } from "@ladle/react";

/** Applies global styles and wraps all stories with the app's CSS */
export const Provider: GlobalProvider = ({ children }) => <>{children}</>;
