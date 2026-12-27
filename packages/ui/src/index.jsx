import React from "react";
import { createRoot } from "react-dom/client";

// Styles: base styles of the dashboard grid library, then the design system (Tailwind, scoped by the #am id on <html>)
import "react-grid-layout/css/styles.css";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "./ui/styles.css";
import App from "./App";

// Remove console.log in production
if (import.meta.env.PROD) {
  console.log = () => {};
}

// Displayed instead of a blank page when a rendering error happens
const ErrorFallback = () => (
  <div style={{ padding: "80px 20px", textAlign: "center" }}>
    <h2 style={{ fontSize: "20px", fontWeight: 700, marginBottom: "10px" }}>Something went wrong</h2>
    <p style={{ marginBottom: "20px" }}>An unexpected error occured. Please reload the page.</p>
    <button
      type="button"
      style={{
        padding: "10px 18px",
        borderRadius: "6px",
        background: "rgb(var(--am-primary))",
        color: "#fff",
        fontWeight: 600,
        cursor: "pointer",
      }}
      onClick={() => window.location.reload()}
    >
      Reload the page
    </button>
  </div>
);

// Catches the rendering errors of the app (React has no hook for it: a class component)
class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  render() {
    return this.state.hasError ? <ErrorFallback /> : this.props.children;
  }
}

// Render the app (React 18 root: automatic batching of the state updates)
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
