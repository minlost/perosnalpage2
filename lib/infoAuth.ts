import { isPasswordValid } from "@/lib/basicAuth";

export const isInfoAuthorized = (header: string | null) =>
  isPasswordValid(header, process.env.INFO_PASSWORD);
