/** Body of every error answer, as described in RFC 9457. */
export type Problem = {
  type: string;
  title: string;
  status: number;
  /** Messages for each invalid field. */
  errors?: Record<string, string[]>;
};
