export type ActionState = {
  ok?: boolean;
  /** translation key under a namespace chosen by the form */
  error?: string;
  errorParams?: Record<string, string | number>;
  fieldErrors?: Record<string, string>;
  message?: string;
  data?: Record<string, unknown>;
};
export const initialState: ActionState = {};
