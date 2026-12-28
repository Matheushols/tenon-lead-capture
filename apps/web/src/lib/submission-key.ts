/**
 * Gives the same key to the same content, so that sending again after a lost connection does not
 * create a second enquiry. Different content is a different submission, with its own key.
 */
export function submissionKeys(): (content: unknown) => string {
  let last = { content: "", key: "" };

  return (value) => {
    const content = JSON.stringify(value);
    if (content !== last.content) last = { content, key: crypto.randomUUID() };
    return last.key;
  };
}
