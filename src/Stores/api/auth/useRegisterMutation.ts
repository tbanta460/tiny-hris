"use client";
import { useLoginMutation } from "./useLoginMutation";
export function useRegisterMutation() {
  return useLoginMutation("register");
}
