"use client"

import { useMutation, useQueryClient } from "@tanstack/react-query"
import { apiPost } from "@/lib/api"

/**
 * Record that a Transfer Certificate was printed. The certificate itself is
 * laid out client-side (app/tc) and never stored; the backend keeps one
 * `generate-tc` audit entry naming the TC no., reg. no. and student.
 */
export function useLogTc() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { tcNo?: string; regNo?: string; studentName?: string }) =>
      apiPost<void>("/tc/log", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["audit"] }),
  })
}
