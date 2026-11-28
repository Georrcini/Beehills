"use client"

import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { Button } from "@/components/ui/button"
import { signOutAction } from "@/lib/auth/actions"
import { authContent } from "@/lib/content/auth"

/* Ends the Auth.js session. The cart stays with the account; the browser is a guest again. */
export function SignOutButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <Button
      type="button"
      variant="outline"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await signOutAction()
          router.refresh()
        })
      }
      className="h-[57px] w-full text-[15.5px]"
    >
      {pending ? authContent.signedIn.signingOut : authContent.signedIn.signOut}
    </Button>
  )
}
