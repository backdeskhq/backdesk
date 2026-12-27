import React from "react";

// Width of an element, updated when it is resized (replaces react-sizeme, which relies on findDOMNode)
// const [ref, width] = useElementWidth(); <div ref={ref}>…</div>
const useElementWidth = () => {
  const [node, setNode] = React.useState(null);
  const [width, setWidth] = React.useState(0);

  React.useLayoutEffect(() => {
    if (!node) {
      return undefined;
    }
    setWidth(node.getBoundingClientRect().width);
    if (!window.ResizeObserver) {
      return undefined;
    }
    const observer = new window.ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [node]);

  return [setNode, width];
};

export default useElementWidth;
