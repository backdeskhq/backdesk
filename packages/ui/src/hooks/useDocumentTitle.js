import React from "react";

const useDocumentTitle = (title) => {
  const [docTitle, setDocTitle] = React.useState(title);

  React.useEffect(() => {
    if (docTitle) {
      // Update HTML title
      document.title = docTitle;
    }
  }, [docTitle]);

  return [docTitle, setDocTitle];
};

export { useDocumentTitle };
