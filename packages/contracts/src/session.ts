import { z } from "zod";

export const signIn = z.object({ password: z.string("This field is required") });

export type SignIn = z.infer<typeof signIn>;
