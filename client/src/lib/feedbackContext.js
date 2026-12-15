import { createContext, use } from "react";

export const FeedbackContext = createContext(null);

// { toast(message, "success" | "error"), confirm({ title, description, action }) }
export const useFeedback = () => use(FeedbackContext);
