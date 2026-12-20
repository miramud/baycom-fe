import { redirect } from 'next/navigation'

/** /hr/requests has no page of its own: open the first kind of request. */
export default function RequestsIndex() {
  redirect('/hr/requests/travel')
}
